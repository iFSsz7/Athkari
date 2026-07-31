import { addDaysToDateKey, riyadhDateKeyToUtcIso, todayRiyadhDateKey } from '@/lib/dateTime';
import { sortAndRankStandings } from '@/lib/standingsSort';
import type {
  RawFixture,
  RawFixtureEvent,
  RawFixtureStatistics,
  RawStandingRow,
  RawTeam,
  RawTeamLineup,
} from '@/providers/football/schemas';
import { mockCompetitionId, mockSeasonId, mockTeams, mockVenues } from '@/providers/football/mock/data/teamsAndVenues';
import { generateSquad } from '@/providers/football/mock/generateSquad';
import { createSeededRandom, hashStringToSeed, pick, randomInt } from '@/providers/football/mock/prng';

const FORMATIONS = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2', '4-1-4-1'];
const SCORE_POOL = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4];

function toRawTeam(team: (typeof mockTeams)[number]): RawTeam {
  const { venueId: _venueId, ...rest } = team;
  return rest;
}

const venueById = new Map(mockVenues.map((v) => [v.id, v]));
const teamById = new Map(mockTeams.map((t) => [t.id, t]));

const playersByTeamCache = new Map<string, ReturnType<typeof generateSquad>>();
function playersFor(teamId: string) {
  if (!playersByTeamCache.has(teamId)) {
    playersByTeamCache.set(teamId, generateSquad(teamId));
  }
  return playersByTeamCache.get(teamId)!;
}

/** Circle-method round robin: returns `teams.length - 1` rounds of `teams.length / 2` pairings. */
function roundRobinRounds(teamIds: string[]): [string, string][][] {
  const n = teamIds.length;
  const rotating = teamIds.slice(1);
  const fixed = teamIds[0];
  const rounds: [string, string][][] = [];

  for (let r = 0; r < n - 1; r++) {
    const order = [fixed, ...rotating];
    const round: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const home = order[i];
      const away = order[n - 1 - i];
      round.push((r + i) % 2 === 0 ? [home, away] : [away, home]);
    }
    rounds.push(round);
    rotating.unshift(rotating.pop()!);
  }
  return rounds;
}

interface ScheduledMatch {
  home: string;
  away: string;
  kickoffIso: string;
  status: RawFixture['status'];
  elapsedMinutes: number | null; // for live/finished score generation
}

function buildSchedule(): ScheduledMatch[] {
  const teamIds = mockTeams.map((t) => t.id);
  const allRounds = roundRobinRounds(teamIds);
  const rounds = allRounds.slice(0, 6); // rounds[3] is "this week" (spans yesterday/today/tomorrow)

  const today = todayRiyadhDateKey();
  const schedule: ScheduledMatch[] = [];

  rounds.forEach((round, roundIndex) => {
    const weekOffset = roundIndex - 3; // -3, -2, -1, 0, 1, 2

    if (weekOffset !== 0) {
      const dateKey = addDaysToDateKey(today, weekOffset * 7);
      const isPast = weekOffset < 0;
      round.forEach(([home, away]) => {
        schedule.push({
          home,
          away,
          kickoffIso: riyadhDateKeyToUtcIso(dateKey, 20, 0),
          status: isPast ? 'finished' : 'scheduled',
          elapsedMinutes: isPast ? 90 : null,
        });
      });
      return;
    }

    // "This round" (weekOffset === 0): spread 9 matches across yesterday / today / tomorrow so
    // every Matches-screen day bucket and every fixture status has at least one example.
    const yesterday = addDaysToDateKey(today, -1);
    const tomorrow = addDaysToDateKey(today, 1);
    const now = new Date();

    round.forEach(([home, away], i) => {
      if (i < 3) {
        schedule.push({
          home,
          away,
          kickoffIso: riyadhDateKeyToUtcIso(yesterday, 18 + i, 0),
          status: 'finished',
          elapsedMinutes: 90,
        });
      } else if (i === 3) {
        // Already finished earlier today.
        const kickoff = new Date(now.getTime() - 3 * 60 * 60 * 1000);
        schedule.push({ home, away, kickoffIso: kickoff.toISOString(), status: 'finished', elapsedMinutes: 90 });
      } else if (i === 4) {
        // In progress right now.
        const kickoff = new Date(now.getTime() - 58 * 60 * 1000);
        const elapsed = Math.min(90, Math.max(1, Math.round((now.getTime() - kickoff.getTime()) / 60000)));
        schedule.push({ home, away, kickoffIso: kickoff.toISOString(), status: 'live', elapsedMinutes: elapsed });
      } else if (i === 5) {
        // Kicks off later today.
        const kickoff = new Date(now.getTime() + 3 * 60 * 60 * 1000);
        schedule.push({ home, away, kickoffIso: kickoff.toISOString(), status: 'scheduled', elapsedMinutes: null });
      } else {
        schedule.push({
          home,
          away,
          kickoffIso: riyadhDateKeyToUtcIso(tomorrow, 17 + (i - 6) * 2, 0),
          status: 'scheduled',
          elapsedMinutes: null,
        });
      }
    });
  });

  return schedule;
}

function generateScoreline(rand: () => number, elapsedMinutes: number | null): [number, number] {
  if (elapsedMinutes == null) return [0, 0];
  // Live matches (elapsed < 90) tend to have fewer goals so far than a full finished match.
  const pool = elapsedMinutes < 90 ? SCORE_POOL.filter((n) => n <= 2) : SCORE_POOL;
  return [pick(rand, pool), pick(rand, pool)];
}

function generateEventsForSide(
  rand: () => number,
  fixtureId: string,
  teamId: string,
  goals: number,
  elapsedMinutes: number,
): { events: RawFixtureEvent[]; redCards: number } {
  const squad = playersFor(teamId);
  const attackers = squad.filter((p) => p.position === 'FW' || p.position === 'MF');
  const events: RawFixtureEvent[] = [];

  for (let g = 0; g < goals; g++) {
    const scorer = pick(rand, attackers.length > 0 ? attackers : squad);
    const minute = randomInt(rand, 1, Math.max(1, elapsedMinutes));
    const isPenalty = rand() < 0.15;
    events.push({
      id: `${fixtureId}-${teamId}-goal-${g}`,
      fixture_id: fixtureId,
      team_id: teamId,
      type: isPenalty ? 'penalty_goal' : 'goal',
      minute,
      added_time: minute > 90 ? randomInt(rand, 1, 5) : null,
      player: { id: scorer.id, name: scorer.name },
      related_player: null,
      detail: null,
    });
  }

  const yellowCount = randomInt(rand, 0, 3);
  for (let y = 0; y < yellowCount; y++) {
    const player = pick(rand, squad);
    events.push({
      id: `${fixtureId}-${teamId}-yellow-${y}`,
      fixture_id: fixtureId,
      team_id: teamId,
      type: 'yellow_card',
      minute: randomInt(rand, 1, Math.max(1, elapsedMinutes)),
      added_time: null,
      player: { id: player.id, name: player.name },
      related_player: null,
      detail: null,
    });
  }

  let redCards = 0;
  if (rand() < 0.12) {
    const player = pick(rand, squad);
    events.push({
      id: `${fixtureId}-${teamId}-red`,
      fixture_id: fixtureId,
      team_id: teamId,
      type: 'red_card',
      minute: randomInt(rand, 1, Math.max(1, elapsedMinutes)),
      added_time: null,
      player: { id: player.id, name: player.name },
      related_player: null,
      detail: null,
    });
    redCards = 1;
  }

  return { events, redCards };
}

function generateStatisticsForSide(
  rand: () => number,
  teamId: string,
  goalsFor: number,
  goalsAgainst: number,
  yellowCards: number,
  redCards: number,
  possessionPct: number,
): RawFixtureStatistics {
  const shotsOnTarget = Math.max(goalsFor, randomInt(rand, goalsFor, goalsFor + 4));
  return {
    team_id: teamId,
    formation: pick(rand, FORMATIONS),
    possession_pct: possessionPct,
    shots_total: shotsOnTarget + randomInt(rand, 2, 9),
    shots_on_target: shotsOnTarget,
    corners: randomInt(rand, 1, 9),
    fouls: randomInt(rand, 4, 15),
    offsides: randomInt(rand, 0, 4),
    saves: Math.max(0, goalsAgainst === 0 ? randomInt(rand, 1, 6) : randomInt(rand, 0, 4)),
    yellow_cards: yellowCards,
    red_cards: redCards,
  };
}

function generateLineupForSide(teamId: string, formation: string): RawTeamLineup {
  const squad = playersFor(teamId);
  const gks = squad.filter((p) => p.position === 'GK');
  const dfs = squad.filter((p) => p.position === 'DF');
  const mfs = squad.filter((p) => p.position === 'MF');
  const fws = squad.filter((p) => p.position === 'FW');

  const starters = [gks[0], ...dfs.slice(0, 4), ...mfs.slice(0, 4), ...fws.slice(0, 2)].filter(Boolean);
  const startingIds = new Set(starters.map((p) => p!.id));
  const substitutes = squad.filter((p) => !startingIds.has(p.id)).slice(0, 7);

  return {
    team_id: teamId,
    formation,
    starters: starters.map((player, i) => ({
      player: player!,
      role: 'starter',
      position: player!.position,
      is_captain: i === 5,
      formation_slot: String(i + 1),
    })),
    substitutes: substitutes.map((player) => ({
      player,
      role: 'substitute',
      position: player.position,
      is_captain: false,
      formation_slot: null,
    })),
  };
}

function buildDataset() {
  const schedule = buildSchedule();
  const fixtures: RawFixture[] = [];
  const eventsByFixture = new Map<string, RawFixtureEvent[]>();
  const statsByFixture = new Map<string, RawFixtureStatistics[]>();
  const lineupsByFixture = new Map<string, RawTeamLineup[]>();

  schedule.forEach((match, i) => {
    const fixtureId = `fixture-${i + 1}`;
    const rand = createSeededRandom(hashStringToSeed(fixtureId));
    const homeTeam = teamById.get(match.home)!;
    const awayTeam = teamById.get(match.away)!;
    const venue = venueById.get(homeTeam.venueId) ?? null;

    const isPlayed = match.status === 'finished' || match.status === 'live';
    const [homeGoals, awayGoals] = isPlayed ? generateScoreline(rand, match.elapsedMinutes) : [0, 0];

    let homeRedCards: number | null = null;
    let awayRedCards: number | null = null;

    if (isPlayed) {
      const homeGen = generateEventsForSide(rand, fixtureId, match.home, homeGoals, match.elapsedMinutes ?? 90);
      const awayGen = generateEventsForSide(rand, fixtureId, match.away, awayGoals, match.elapsedMinutes ?? 90);
      const allEvents = [...homeGen.events, ...awayGen.events].sort((a, b) => a.minute - b.minute);
      eventsByFixture.set(fixtureId, allEvents);
      homeRedCards = homeGen.redCards;
      awayRedCards = awayGen.redCards;

      const homePossession = randomInt(rand, 38, 62);
      const homeYellows = allEvents.filter((e) => e.team_id === match.home && e.type === 'yellow_card').length;
      const awayYellows = allEvents.filter((e) => e.team_id === match.away && e.type === 'yellow_card').length;
      statsByFixture.set(fixtureId, [
        generateStatisticsForSide(rand, match.home, homeGoals, awayGoals, homeYellows, homeRedCards, homePossession),
        generateStatisticsForSide(
          rand,
          match.away,
          awayGoals,
          homeGoals,
          awayYellows,
          awayRedCards,
          100 - homePossession,
        ),
      ]);

      const formation = pick(rand, FORMATIONS);
      lineupsByFixture.set(fixtureId, [
        generateLineupForSide(match.home, formation),
        generateLineupForSide(match.away, pick(rand, FORMATIONS)),
      ]);
    }

    fixtures.push({
      id: fixtureId,
      provider_id: `mock-fixture-${i + 1}`,
      competition_id: mockCompetitionId,
      season_id: mockSeasonId,
      round: String(12 + Math.floor(i / 9)),
      kickoff_utc: match.kickoffIso,
      status: match.status,
      status_minute: match.status === 'live' ? match.elapsedMinutes : null,
      venue,
      home_team: toRawTeam(homeTeam),
      away_team: toRawTeam(awayTeam),
      home_score: isPlayed ? homeGoals : null,
      away_score: isPlayed ? awayGoals : null,
      home_score_ht: match.status === 'finished' ? Math.min(homeGoals, randomInt(rand, 0, homeGoals)) : null,
      away_score_ht: match.status === 'finished' ? Math.min(awayGoals, randomInt(rand, 0, awayGoals)) : null,
      home_red_cards: homeRedCards,
      away_red_cards: awayRedCards,
    });
  });

  const standingsRows = mockTeams.map((team) => {
    const played = fixtures.filter(
      (f) => f.status === 'finished' && (f.home_team.id === team.id || f.away_team.id === team.id),
    );
    let won = 0;
    let drawn = 0;
    let lost = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
    const formResults: ('W' | 'D' | 'L')[] = [];

    played
      .slice()
      .sort((a, b) => new Date(a.kickoff_utc).getTime() - new Date(b.kickoff_utc).getTime())
      .forEach((f) => {
        const isHome = f.home_team.id === team.id;
        const gf = (isHome ? f.home_score : f.away_score) ?? 0;
        const ga = (isHome ? f.away_score : f.home_score) ?? 0;
        goalsFor += gf;
        goalsAgainst += ga;
        if (gf > ga) {
          won += 1;
          formResults.push('W');
        } else if (gf === ga) {
          drawn += 1;
          formResults.push('D');
        } else {
          lost += 1;
          formResults.push('L');
        }
      });

    return {
      teamId: team.id,
      teamNameAr: team.name.ar,
      played: played.length,
      won,
      drawn,
      lost,
      goalsFor,
      goalsAgainst,
      points: won * 3 + drawn,
      form: formResults.slice(-5),
    };
  });

  const ranked = sortAndRankStandings(standingsRows);
  const standings: RawStandingRow[] = ranked.map((row) => ({
    position: row.position,
    team: toRawTeam(teamById.get(row.teamId)!),
    played: row.played,
    won: row.won,
    drawn: row.drawn,
    lost: row.lost,
    goals_for: row.goalsFor,
    goals_against: row.goalsAgainst,
    points: row.points,
    form: standingsRows.find((r) => r.teamId === row.teamId)?.form ?? null,
  }));

  return { fixtures, eventsByFixture, statsByFixture, lineupsByFixture, standings };
}

export const mockDataset = buildDataset();
export { playersFor };
