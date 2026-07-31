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

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const { teamId, pastLimit = 5, upcomingLimit = 5 } = await req.json().catch(() => ({}));
    if (!teamId || typeof teamId !== 'string') return errorResponse('teamId is required');

    const admin = createServiceRoleClient();
    const teamFilter = `home_team_id.eq.${teamId},away_team_id.eq.${teamId}`;

    const [{ data: pastRows, error: pastError }, { data: upcomingRows, error: upcomingError }] = await Promise.all([
      withTimeout(
        admin
          .from('fixtures')
          .select(FIXTURE_SELECT)
          .or(teamFilter)
          .eq('status', 'finished')
          .order('kickoff_at', { ascending: false })
          .limit(pastLimit),
        8000,
      ),
      withTimeout(
        admin
          .from('fixtures')
          .select(FIXTURE_SELECT)
          .or(teamFilter)
          .eq('status', 'scheduled')
          .order('kickoff_at', { ascending: true })
          .limit(upcomingLimit),
        8000,
      ),
    ]);
    if (pastError) throw pastError;
    if (upcomingError) throw upcomingError;

    return jsonResponse({
      past: ((pastRows ?? []) as unknown as DbFixtureRow[]).map(mapFixture),
      upcoming: ((upcomingRows ?? []) as unknown as DbFixtureRow[]).map(mapFixture),
    });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load team fixtures', 500);
  }
});
