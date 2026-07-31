import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';

/**
 * Scheduled job: pulls fixtures from the chosen football data provider and upserts them into the
 * `fixtures` table (keyed on `provider_id`, per DATABASE.md §2).
 *
 * NOT YET WIRED TO A REAL PROVIDER — no vendor (API-Football vs Sportmonks) has been contracted
 * yet (see DATA_PROVIDER_SETUP.md §3/§7). This function currently only proves out the sync-log +
 * upsert-shape plumbing against the DB; `fetchFixturesFromProvider` is the single seam to fill in
 * once a vendor is chosen — implement it to call the vendor's fixtures endpoint and map its
 * response into the shape `upsertFixtures` expects (which matches supabase/migrations/0003_fixtures.sql).
 *
 * Schedule this with Supabase's pg_cron (`select cron.schedule(...)` calling this function's URL)
 * or an external scheduler, roughly every 5 minutes during matchdays.
 */

interface ProviderFixture {
  providerId: string;
  competitionProviderId: string;
  seasonProviderId: string;
  homeTeamProviderId: string;
  awayTeamProviderId: string;
  venueProviderId: string | null;
  round: string | null;
  kickoffUtc: string;
  status: string;
  statusMinute: number | null;
  homeScore: number | null;
  awayScore: number | null;
  homeScoreHt: number | null;
  awayScoreHt: number | null;
}

async function fetchFixturesFromProvider(apiKey: string): Promise<ProviderFixture[]> {
  // TODO: replace with the real provider call once a vendor is contracted, e.g.:
  //   const res = await fetch('https://v3.football.api-sports.io/fixtures?league=307&season=2025', {
  //     headers: { 'x-apisports-key': apiKey },
  //   });
  //   const json = await res.json();
  //   return json.response.map(mapApiFootballFixture);
  void apiKey;
  return [];
}

async function upsertFixtures(admin: ReturnType<typeof createServiceRoleClient>, fixtures: ProviderFixture[]) {
  if (fixtures.length === 0) return 0;

  // Resolve provider_id -> internal uuid for every FK this table needs, then upsert on provider_id.
  const providerIds = {
    competitions: [...new Set(fixtures.map((f) => f.competitionProviderId))],
    seasons: [...new Set(fixtures.map((f) => f.seasonProviderId))],
    teams: [...new Set(fixtures.flatMap((f) => [f.homeTeamProviderId, f.awayTeamProviderId]))],
    venues: [...new Set(fixtures.map((f) => f.venueProviderId).filter((id): id is string => Boolean(id)))],
  };

  const [{ data: competitions }, { data: seasons }, { data: teams }, { data: venues }] = await Promise.all([
    admin.from('competitions').select('id, provider_id').in('provider_id', providerIds.competitions),
    admin.from('seasons').select('id, provider_id').in('provider_id', providerIds.seasons),
    admin.from('teams').select('id, provider_id').in('provider_id', providerIds.teams),
    providerIds.venues.length > 0
      ? admin.from('venues').select('id, provider_id').in('provider_id', providerIds.venues)
      : Promise.resolve({ data: [] as { id: string; provider_id: string }[] }),
  ]);

  const idFor = (rows: { id: string; provider_id: string }[] | null, providerId: string | null) =>
    providerId ? ((rows ?? []).find((r) => r.provider_id === providerId)?.id ?? null) : null;

  const rows = fixtures
    .map((f) => ({
      provider_id: f.providerId,
      competition_id: idFor(competitions, f.competitionProviderId),
      season_id: idFor(seasons, f.seasonProviderId),
      home_team_id: idFor(teams, f.homeTeamProviderId),
      away_team_id: idFor(teams, f.awayTeamProviderId),
      venue_id: idFor(venues, f.venueProviderId),
      round: f.round,
      kickoff_at: f.kickoffUtc,
      status: f.status,
      status_minute: f.statusMinute,
      home_score: f.homeScore,
      away_score: f.awayScore,
      home_score_ht: f.homeScoreHt,
      away_score_ht: f.awayScoreHt,
    }))
    // Skip any fixture whose competition/season/teams haven't been synced yet — never insert a
    // row with a null required FK.
    .filter((r) => r.competition_id && r.season_id && r.home_team_id && r.away_team_id);

  if (rows.length === 0) return 0;

  const { error } = await admin.from('fixtures').upsert(rows, { onConflict: 'provider_id' });
  if (error) throw error;
  return rows.length;
}

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const startedAt = new Date().toISOString();
  const admin = createServiceRoleClient();

  try {
    const apiKey = Deno.env.get('FOOTBALL_API_KEY');
    if (!apiKey) throw new Error('FOOTBALL_API_KEY secret is not configured');

    const providerFixtures = await fetchFixturesFromProvider(apiKey);
    const recordsProcessed = await upsertFixtures(admin, providerFixtures);

    await admin.from('provider_sync_logs').insert({
      job_name: 'fixtures-sync',
      status: recordsProcessed > 0 || providerFixtures.length === 0 ? 'success' : 'partial',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      records_processed: recordsProcessed,
    });

    return jsonResponse({ ok: true, recordsProcessed });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'fixtures-sync failed';
    await admin.from('provider_sync_logs').insert({
      job_name: 'fixtures-sync',
      status: 'failed',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      error_message: message,
    });
    return errorResponse(message, 500);
  }
});
