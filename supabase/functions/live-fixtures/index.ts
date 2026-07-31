import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { mapFixture, type DbFixtureRow } from '../_shared/mappers.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

const FIXTURE_SELECT = `
  id, provider_id, competition_id, season_id, round, kickoff_at, status, status_minute,
  home_score, away_score, home_score_ht, away_score_ht,
  home_team:teams!fixtures_home_team_id_fkey(id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club),
  away_team:teams!fixtures_away_team_id_fkey(id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club),
  venue:venues(id, name_ar, name_en, city_ar, city_en, capacity)
`;

/** Riyadh (UTC+3, fixed offset, no DST) day boundaries expressed in UTC. */
function riyadhDayRangeUtc(dateKey: string): { startUtc: string; endUtc: string } {
  const [year, month, day] = dateKey.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, day, -3, 0, 0));
  const end = new Date(Date.UTC(year, month - 1, day + 1, -3, 0, 0));
  return { startUtc: start.toISOString(), endUtc: end.toISOString() };
}

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) {
    return errorResponse('Too many requests', 429);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const mode = body.mode === 'by-date' ? 'by-date' : 'live';
    const competitionId: string | undefined = body.competitionId;
    const dateKey: string | undefined = body.dateKey;

    if (mode === 'by-date' && (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey))) {
      return errorResponse('dateKey (YYYY-MM-DD) is required for mode "by-date"');
    }

    const admin = createServiceRoleClient();
    let query = admin.from('fixtures').select(FIXTURE_SELECT);

    if (competitionId) query = query.eq('competition_id', competitionId);

    if (mode === 'live') {
      query = query.in('status', ['live', 'halftime']);
    } else {
      const { startUtc, endUtc } = riyadhDayRangeUtc(dateKey!);
      query = query.gte('kickoff_at', startUtc).lt('kickoff_at', endUtc);
    }

    const { data, error } = await withTimeout(query.order('kickoff_at', { ascending: true }), 8000);
    if (error) throw error;

    const fixtures = ((data ?? []) as unknown as DbFixtureRow[]).map(mapFixture);
    return jsonResponse(fixtures);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load fixtures', 500);
  }
});
