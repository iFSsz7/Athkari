import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';

/**
 * Scheduled job: pulls the league table from the provider and upserts `standings` rows (one per
 * season+team, per supabase/migrations/0003_fixtures.sql). See fixtures-sync/index.ts for the
 * same "not yet wired to a real vendor" caveat — `fetchStandingsFromProvider` is the seam to fill
 * in. Run this after each round completes, or on a periodic schedule (e.g. every 30 minutes).
 */

interface ProviderStandingRow {
  seasonProviderId: string;
  teamProviderId: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  form: string | null;
}

async function fetchStandingsFromProvider(apiKey: string): Promise<ProviderStandingRow[]> {
  // TODO: replace with the real provider call once a vendor is contracted.
  void apiKey;
  return [];
}

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const startedAt = new Date().toISOString();
  const admin = createServiceRoleClient();

  try {
    const apiKey = Deno.env.get('FOOTBALL_API_KEY');
    if (!apiKey) throw new Error('FOOTBALL_API_KEY secret is not configured');

    const rows = await fetchStandingsFromProvider(apiKey);

    const seasonIds = [...new Set(rows.map((r) => r.seasonProviderId))];
    const teamIds = [...new Set(rows.map((r) => r.teamProviderId))];
    const [{ data: seasons }, { data: teams }] = await Promise.all([
      seasonIds.length
        ? admin.from('seasons').select('id, provider_id, competition_id').in('provider_id', seasonIds)
        : Promise.resolve({ data: [] }),
      teamIds.length
        ? admin.from('teams').select('id, provider_id').in('provider_id', teamIds)
        : Promise.resolve({ data: [] }),
    ]);
    const idFor = (list: { id: string; provider_id: string }[] | null, providerId: string) =>
      (list ?? []).find((r) => r.provider_id === providerId)?.id ?? null;
    const seasonFor = (providerId: string) =>
      (seasons ?? []).find((s: Record<string, unknown>) => s.provider_id === providerId);

    const upsertRows = rows
      .map((r) => ({
        season_id: idFor(seasons as { id: string; provider_id: string }[], r.seasonProviderId),
        team_id: idFor(teams, r.teamProviderId),
        competition_id: (seasonFor(r.seasonProviderId)?.competition_id as string | undefined) ?? null,
        position: r.position,
        played: r.played,
        won: r.won,
        drawn: r.drawn,
        lost: r.lost,
        goals_for: r.goalsFor,
        goals_against: r.goalsAgainst,
        points: r.points,
        form: r.form,
        updated_at: new Date().toISOString(),
      }))
      .filter((r) => r.season_id && r.team_id && r.competition_id);

    let recordsProcessed = 0;
    if (upsertRows.length > 0) {
      const { error } = await admin.from('standings').upsert(upsertRows, { onConflict: 'season_id,team_id' });
      if (error) throw error;
      recordsProcessed = upsertRows.length;
    }

    await admin.from('provider_sync_logs').insert({
      job_name: 'standings-sync',
      status: 'success',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      records_processed: recordsProcessed,
    });

    return jsonResponse({ ok: true, recordsProcessed });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'standings-sync failed';
    await admin.from('provider_sync_logs').insert({
      job_name: 'standings-sync',
      status: 'failed',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      error_message: message,
    });
    return errorResponse(message, 500);
  }
});
