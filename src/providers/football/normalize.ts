import type { z } from 'zod';

import type {
  Competition,
  Fixture,
  FixtureDetails,
  FixtureEvent,
  FixtureStatistics,
  HeadToHeadFixture,
  Player,
  StandingRow,
  Team,
  TeamDetails,
  TeamLineup,
  Venue,
} from '@/providers/football/types';
import {
  rawCompetitionSchema,
  rawFixtureEventSchema,
  rawFixtureSchema,
  rawFixtureStatisticsSchema,
  rawHeadToHeadFixtureSchema,
  rawPlayerSchema,
  rawStandingRowSchema,
  rawTeamDetailsSchema,
  rawTeamLineupSchema,
  rawTeamSchema,
  rawVenueSchema,
  type RawCompetition,
  type RawFixture,
  type RawFixtureEvent,
  type RawFixtureStatistics,
  type RawHeadToHeadFixture,
  type RawPlayer,
  type RawStandingRow,
  type RawTeam,
  type RawTeamDetails,
  type RawTeamLineup,
  type RawVenue,
} from '@/providers/football/schemas';

export function normalizeTeam(raw: RawTeam): Team {
  return {
    id: raw.id,
    providerId: raw.provider_id ?? null,
    name: raw.name,
    shortName: raw.short_name,
    badgeUrl: raw.badge_url ?? null,
    isSaudiClub: raw.is_saudi_club,
  };
}

export function normalizeVenue(raw: RawVenue): Venue {
  return { id: raw.id, name: raw.name, city: raw.city, capacity: raw.capacity ?? null };
}

export function normalizePlayer(raw: RawPlayer): Player {
  return {
    id: raw.id,
    name: raw.name,
    position: raw.position ?? null,
    shirtNumber: raw.shirt_number ?? null,
    nationality: raw.nationality ?? null,
    photoUrl: raw.photo_url ?? null,
  };
}

export function normalizeCompetition(raw: RawCompetition): Competition {
  return {
    id: raw.id,
    providerId: raw.provider_id ?? null,
    name: raw.name,
    shortName: raw.short_name,
    country: raw.country,
    logoUrl: raw.logo_url ?? null,
    qualificationRules: raw.qualification_rules,
    currentSeasonId: raw.current_season_id ?? null,
  };
}

export function normalizeFixture(raw: RawFixture): Fixture {
  const hasRedCardData = raw.home_red_cards != null || raw.away_red_cards != null;
  return {
    id: raw.id,
    providerId: raw.provider_id ?? null,
    competitionId: raw.competition_id,
    seasonId: raw.season_id,
    round: raw.round ?? null,
    kickoffAt: raw.kickoff_utc,
    status: raw.status,
    statusMinute: raw.status_minute ?? null,
    venue: raw.venue ? normalizeVenue(raw.venue) : null,
    home: {
      team: normalizeTeam(raw.home_team),
      score: raw.home_score ?? null,
      scoreHalfTime: raw.home_score_ht ?? null,
    },
    away: {
      team: normalizeTeam(raw.away_team),
      score: raw.away_score ?? null,
      scoreHalfTime: raw.away_score_ht ?? null,
    },
    redCards: hasRedCardData ? { home: raw.home_red_cards ?? 0, away: raw.away_red_cards ?? 0 } : null,
  };
}

export function normalizeFixtureEvent(raw: RawFixtureEvent): FixtureEvent {
  return {
    id: raw.id,
    fixtureId: raw.fixture_id,
    teamId: raw.team_id ?? null,
    type: raw.type,
    minute: raw.minute,
    addedTime: raw.added_time ?? null,
    player: raw.player ?? null,
    relatedPlayer: raw.related_player ?? null,
    detail: raw.detail ?? null,
  };
}

export function normalizeFixtureStatistics(raw: RawFixtureStatistics): FixtureStatistics {
  return {
    teamId: raw.team_id,
    formation: raw.formation ?? null,
    possessionPct: raw.possession_pct ?? null,
    shotsTotal: raw.shots_total ?? null,
    shotsOnTarget: raw.shots_on_target ?? null,
    corners: raw.corners ?? null,
    fouls: raw.fouls ?? null,
    offsides: raw.offsides ?? null,
    saves: raw.saves ?? null,
    yellowCards: raw.yellow_cards ?? null,
    redCards: raw.red_cards ?? null,
  };
}

export function normalizeTeamLineup(raw: RawTeamLineup): TeamLineup {
  const mapPlayer = (p: RawTeamLineup['starters'][number]) => ({
    player: normalizePlayer(p.player),
    role: p.role,
    position: p.position ?? null,
    isCaptain: p.is_captain,
    formationSlot: p.formation_slot ?? null,
  });
  return {
    teamId: raw.team_id,
    formation: raw.formation ?? null,
    starters: raw.starters.map(mapPlayer),
    substitutes: raw.substitutes.map(mapPlayer),
  };
}

export function normalizeStandingRow(raw: RawStandingRow): StandingRow {
  return {
    position: raw.position,
    team: normalizeTeam(raw.team),
    played: raw.played,
    won: raw.won,
    drawn: raw.drawn,
    lost: raw.lost,
    goalsFor: raw.goals_for,
    goalsAgainst: raw.goals_against,
    goalDifference: raw.goals_for - raw.goals_against,
    points: raw.points,
    form: raw.form ?? null,
  };
}

export function normalizeHeadToHeadFixture(raw: RawHeadToHeadFixture): HeadToHeadFixture {
  return {
    fixtureId: raw.fixture_id,
    kickoffAt: raw.kickoff_utc,
    status: raw.status,
    home: { team: normalizeTeam(raw.home_team), score: raw.home_score ?? null, scoreHalfTime: null },
    away: { team: normalizeTeam(raw.away_team), score: raw.away_score ?? null, scoreHalfTime: null },
  };
}

export function normalizeTeamDetails(raw: RawTeamDetails): TeamDetails {
  return {
    ...normalizeTeam(raw),
    venue: raw.venue ? normalizeVenue(raw.venue) : null,
    foundedYear: raw.founded_year ?? null,
    leaguePosition: raw.league_position ?? null,
    points: raw.points ?? null,
    form: raw.form ?? null,
    squad: raw.squad ? raw.squad.map(normalizePlayer) : null,
  };
}

/**
 * Validates a raw provider payload item-by-item and normalizes only what passes. Invalid items
 * are dropped and logged rather than coerced into fake/zeroed data — see DATA_PROVIDER_SETUP.md §5.
 */
export function validateAndNormalizeList<RawShape, Domain>(
  items: unknown[],
  schema: z.ZodType<RawShape, z.ZodTypeDef, any>,
  normalize: (raw: RawShape) => Domain,
  context: string,
): Domain[] {
  const results: Domain[] = [];
  for (const item of items) {
    const parsed = schema.safeParse(item);
    if (parsed.success) {
      results.push(normalize(parsed.data));
    } else if (__DEV__) {
      console.warn(`[football-provider] dropped invalid ${context} record:`, parsed.error.flatten());
    }
  }
  return results;
}

export function buildFixtureDetails(
  fixture: Fixture,
  events: FixtureEvent[],
  statistics: FixtureStatistics[] | null,
  lineups: TeamLineup[] | null,
  headToHead: HeadToHeadFixture[] | null,
): FixtureDetails {
  return { ...fixture, events, statistics, lineups, headToHead };
}

export const schemas = {
  rawCompetitionSchema,
  rawFixtureSchema,
  rawFixtureEventSchema,
  rawFixtureStatisticsSchema,
  rawTeamLineupSchema,
  rawStandingRowSchema,
  rawTeamSchema,
  rawTeamDetailsSchema,
  rawVenueSchema,
  rawPlayerSchema,
  rawHeadToHeadFixtureSchema,
};
