import { toRiyadhDateKey } from '@/lib/dateTime';
import {
  buildFixtureDetails,
  normalizeCompetition,
  normalizeFixture,
  normalizeFixtureEvent,
  normalizeFixtureStatistics,
  normalizeStandingRow,
  normalizeTeam,
  normalizeTeamLineup,
  normalizeVenue,
  validateAndNormalizeList,
} from '@/providers/football/normalize';
import {
  rawCompetitionSchema,
  rawFixtureEventSchema,
  rawFixtureSchema,
  rawFixtureStatisticsSchema,
  rawStandingRowSchema,
  rawTeamLineupSchema,
  rawTeamSchema,
} from '@/providers/football/schemas';
import { mockCompetition, mockSeasonId, mockTeams } from '@/providers/football/mock/data/teamsAndVenues';
import { mockDataset, playersFor } from '@/providers/football/mock/generateSeason';
import { createSeededRandom, hashStringToSeed, randomInt } from '@/providers/football/mock/prng';
import {
  LIVE_FIXTURE_STATUSES,
  type Fixture,
  type FixtureDetails,
  type FootballDataProvider,
  type StandingRow,
  type Team,
  type TeamDetails,
  type TeamLineup,
} from '@/providers/football/types';

function simulateLatency(minMs = 250, maxMs = 600): Promise<void> {
  const delay = Math.floor(minMs + Math.random() * (maxMs - minMs));
  return new Promise((resolve) => setTimeout(resolve, delay));
}

function normalizeFixtures(raw: unknown[]): Fixture[] {
  return validateAndNormalizeList(raw, rawFixtureSchema, normalizeFixture, 'fixture');
}

function getTeamRawById(teamId: string) {
  return mockTeams.find((t) => t.id === teamId);
}

export class MockFootballDataProvider implements FootballDataProvider {
  async getCompetitions() {
    await simulateLatency();
    return validateAndNormalizeList([mockCompetition], rawCompetitionSchema, normalizeCompetition, 'competition');
  }

  async getFixturesByDate(dateKey: string, competitionId?: string) {
    await simulateLatency();
    const raw = mockDataset.fixtures.filter(
      (f) => toRiyadhDateKey(f.kickoff_utc) === dateKey && (!competitionId || f.competition_id === competitionId),
    );
    return normalizeFixtures(raw);
  }

  async getLiveFixtures(competitionId?: string) {
    await simulateLatency(150, 350);
    const raw = mockDataset.fixtures.filter(
      (f) =>
        (LIVE_FIXTURE_STATUSES as string[]).includes(f.status) &&
        (!competitionId || f.competition_id === competitionId),
    );
    return normalizeFixtures(raw);
  }

  async getFixtureDetails(fixtureId: string): Promise<FixtureDetails> {
    await simulateLatency();
    const raw = mockDataset.fixtures.find((f) => f.id === fixtureId);
    if (!raw) throw new Error(`Fixture not found: ${fixtureId}`);
    const fixture = normalizeFixture(rawFixtureSchema.parse(raw));

    const events = await this.getFixtureEvents(fixtureId);
    const statistics = mockDataset.statsByFixture.has(fixtureId) ? await this.getFixtureStatistics(fixtureId) : null;
    const lineups = mockDataset.lineupsByFixture.has(fixtureId) ? await this.getLineups(fixtureId) : null;

    const headToHeadRaw = mockDataset.fixtures.filter(
      (f) =>
        f.status === 'finished' &&
        f.id !== fixtureId &&
        ((f.home_team.id === raw.home_team.id && f.away_team.id === raw.away_team.id) ||
          (f.home_team.id === raw.away_team.id && f.away_team.id === raw.home_team.id)),
    );
    const headToHead = headToHeadRaw
      .sort((a, b) => new Date(b.kickoff_utc).getTime() - new Date(a.kickoff_utc).getTime())
      .slice(0, 5)
      .map((f) => ({
        fixtureId: f.id,
        kickoffAt: f.kickoff_utc,
        status: f.status,
        home: {
          team: normalizeTeam(rawTeamSchema.parse(f.home_team)),
          score: f.home_score ?? null,
          scoreHalfTime: null,
        },
        away: {
          team: normalizeTeam(rawTeamSchema.parse(f.away_team)),
          score: f.away_score ?? null,
          scoreHalfTime: null,
        },
      }));

    return buildFixtureDetails(fixture, events, statistics, lineups, headToHead.length > 0 ? headToHead : null);
  }

  async getStandings(seasonId: string): Promise<StandingRow[]> {
    await simulateLatency();
    if (seasonId !== mockSeasonId) return [];
    return validateAndNormalizeList(mockDataset.standings, rawStandingRowSchema, normalizeStandingRow, 'standing');
  }

  async getTeams(competitionId?: string): Promise<Team[]> {
    await simulateLatency();
    if (competitionId && competitionId !== mockCompetition.id) return [];
    return validateAndNormalizeList(mockTeams, rawTeamSchema, normalizeTeam, 'team');
  }

  async getTeamDetails(teamId: string): Promise<TeamDetails> {
    await simulateLatency();
    const rawTeam = getTeamRawById(teamId);
    if (!rawTeam) throw new Error(`Team not found: ${teamId}`);
    const team = normalizeTeam(rawTeamSchema.parse(rawTeam));

    const venueRaw = mockDataset.fixtures.find((f) => f.home_team.id === teamId)?.venue;
    const standingRow = mockDataset.standings.find((s) => s.team.id === teamId);

    const rand = createSeededRandom(hashStringToSeed(`founded:${teamId}`));
    const foundedYear = 1950 + randomInt(rand, 0, 55);

    const squad = playersFor(teamId).map((p) => ({
      id: p.id,
      name: p.name,
      position: p.position ?? null,
      shirtNumber: p.shirt_number ?? null,
      nationality: p.nationality ?? null,
      photoUrl: p.photo_url ?? null,
    }));

    return {
      ...team,
      venue: venueRaw ? normalizeVenue(venueRaw) : null,
      foundedYear,
      leaguePosition: standingRow?.position ?? null,
      points: standingRow?.points ?? null,
      form: (standingRow?.form as TeamDetails['form']) ?? null,
      squad,
    };
  }

  async getTeamFixtures(teamId: string, opts?: { pastLimit?: number; upcomingLimit?: number }) {
    await simulateLatency();
    const pastLimit = opts?.pastLimit ?? 5;
    const upcomingLimit = opts?.upcomingLimit ?? 5;

    const teamFixtures = mockDataset.fixtures.filter((f) => f.home_team.id === teamId || f.away_team.id === teamId);

    const past = teamFixtures
      .filter((f) => f.status === 'finished')
      .sort((a, b) => new Date(b.kickoff_utc).getTime() - new Date(a.kickoff_utc).getTime())
      .slice(0, pastLimit);

    const upcoming = teamFixtures
      .filter((f) => f.status === 'scheduled')
      .sort((a, b) => new Date(a.kickoff_utc).getTime() - new Date(b.kickoff_utc).getTime())
      .slice(0, upcomingLimit);

    return { past: normalizeFixtures(past), upcoming: normalizeFixtures(upcoming) };
  }

  async getLineups(fixtureId: string): Promise<TeamLineup[]> {
    await simulateLatency(150, 300);
    const raw = mockDataset.lineupsByFixture.get(fixtureId) ?? [];
    return validateAndNormalizeList(raw, rawTeamLineupSchema, normalizeTeamLineup, 'lineup');
  }

  async getFixtureEvents(fixtureId: string) {
    await simulateLatency(150, 300);
    const raw = mockDataset.eventsByFixture.get(fixtureId) ?? [];
    return validateAndNormalizeList(raw, rawFixtureEventSchema, normalizeFixtureEvent, 'fixture event');
  }

  async getFixtureStatistics(fixtureId: string) {
    await simulateLatency(150, 300);
    const raw = mockDataset.statsByFixture.get(fixtureId) ?? [];
    return validateAndNormalizeList(raw, rawFixtureStatisticsSchema, normalizeFixtureStatistics, 'fixture statistics');
  }
}
