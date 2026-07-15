import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  buildFixtureDetails,
  normalizeCompetition,
  normalizeFixture,
  normalizeFixtureEvent,
  normalizeFixtureStatistics,
  normalizeHeadToHeadFixture,
  normalizeStandingRow,
  normalizeTeam,
  normalizeTeamDetails,
  normalizeTeamLineup,
  validateAndNormalizeList,
} from '@/providers/football/normalize';
import {
  rawCompetitionSchema,
  rawFixtureEventSchema,
  rawFixtureSchema,
  rawFixtureStatisticsSchema,
  rawHeadToHeadFixtureSchema,
  rawStandingRowSchema,
  rawTeamDetailsSchema,
  rawTeamLineupSchema,
  rawTeamSchema,
} from '@/providers/football/schemas';
import type {
  Fixture,
  FixtureDetails,
  FootballDataProvider,
  StandingRow,
  Team,
  TeamDetails,
  TeamLineup,
} from '@/providers/football/types';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Placeholder adapter: calls Supabase Edge Functions (never a football-data-provider key
 * directly — see DATA_PROVIDER_SETUP.md). Not exercised against a live backend in this build;
 * every method fails fast and clearly if Supabase isn't configured rather than silently
 * returning empty/mock data, so a misconfiguration is never mistaken for "no matches today".
 */
async function invokeEdgeFunction<T>(functionName: string, body?: Record<string, unknown>): Promise<T> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      `Cannot call Edge Function "${functionName}": Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY or use EXPO_PUBLIC_DATA_MODE=mock.`,
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const { data, error } = await supabase.functions.invoke(functionName, {
      body,
      signal: controller.signal,
    });
    if (error) throw error;
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

export class RemoteFootballDataProvider implements FootballDataProvider {
  async getCompetitions() {
    const data = await invokeEdgeFunction<unknown[]>('get-competitions');
    return validateAndNormalizeList(data, rawCompetitionSchema, normalizeCompetition, 'competition');
  }

  async getFixturesByDate(dateKey: string, competitionId?: string): Promise<Fixture[]> {
    const data = await invokeEdgeFunction<unknown[]>('live-fixtures', { dateKey, competitionId, mode: 'by-date' });
    return validateAndNormalizeList(data, rawFixtureSchema, normalizeFixture, 'fixture');
  }

  async getLiveFixtures(competitionId?: string): Promise<Fixture[]> {
    const data = await invokeEdgeFunction<unknown[]>('live-fixtures', { competitionId, mode: 'live' });
    return validateAndNormalizeList(data, rawFixtureSchema, normalizeFixture, 'fixture');
  }

  async getFixtureDetails(fixtureId: string): Promise<FixtureDetails> {
    const data = await invokeEdgeFunction<{
      fixture: unknown;
      events: unknown[];
      statistics: unknown[] | null;
      lineups: unknown[] | null;
      headToHead: unknown[] | null;
    }>('fixture-details', { fixtureId });

    const fixture = normalizeFixture(rawFixtureSchema.parse(data.fixture));
    const events = validateAndNormalizeList(data.events, rawFixtureEventSchema, normalizeFixtureEvent, 'fixture event');
    const statistics = data.statistics
      ? validateAndNormalizeList(
          data.statistics,
          rawFixtureStatisticsSchema,
          normalizeFixtureStatistics,
          'fixture statistics',
        )
      : null;
    const lineups = data.lineups
      ? validateAndNormalizeList(data.lineups, rawTeamLineupSchema, normalizeTeamLineup, 'lineup')
      : null;
    const headToHead = data.headToHead
      ? validateAndNormalizeList(
          data.headToHead,
          rawHeadToHeadFixtureSchema,
          normalizeHeadToHeadFixture,
          'head-to-head',
        )
      : null;

    return buildFixtureDetails(fixture, events, statistics, lineups, headToHead);
  }

  async getStandings(seasonId: string): Promise<StandingRow[]> {
    const data = await invokeEdgeFunction<unknown[]>('standings', { seasonId });
    return validateAndNormalizeList(data, rawStandingRowSchema, normalizeStandingRow, 'standing');
  }

  async getTeams(competitionId?: string): Promise<Team[]> {
    const data = await invokeEdgeFunction<unknown[]>('teams', { competitionId });
    return validateAndNormalizeList(data, rawTeamSchema, normalizeTeam, 'team');
  }

  async getTeamDetails(teamId: string): Promise<TeamDetails> {
    const data = await invokeEdgeFunction<unknown>('team-details', { teamId });
    return normalizeTeamDetails(rawTeamDetailsSchema.parse(data));
  }

  async getTeamFixtures(teamId: string, opts?: { pastLimit?: number; upcomingLimit?: number }) {
    const data = await invokeEdgeFunction<{ past: unknown[]; upcoming: unknown[] }>('team-fixtures', {
      teamId,
      pastLimit: opts?.pastLimit,
      upcomingLimit: opts?.upcomingLimit,
    });
    return {
      past: validateAndNormalizeList(data.past, rawFixtureSchema, normalizeFixture, 'fixture'),
      upcoming: validateAndNormalizeList(data.upcoming, rawFixtureSchema, normalizeFixture, 'fixture'),
    };
  }

  async getLineups(fixtureId: string): Promise<TeamLineup[]> {
    const data = await invokeEdgeFunction<unknown[]>('lineups', { fixtureId });
    return validateAndNormalizeList(data, rawTeamLineupSchema, normalizeTeamLineup, 'lineup');
  }

  async getFixtureEvents(fixtureId: string) {
    const data = await invokeEdgeFunction<unknown[]>('fixture-events', { fixtureId });
    return validateAndNormalizeList(data, rawFixtureEventSchema, normalizeFixtureEvent, 'fixture event');
  }

  async getFixtureStatistics(fixtureId: string) {
    const data = await invokeEdgeFunction<unknown[]>('fixture-statistics', { fixtureId });
    return validateAndNormalizeList(data, rawFixtureStatisticsSchema, normalizeFixtureStatistics, 'fixture statistics');
  }
}
