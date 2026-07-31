import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { mapTeam, type DbTeamRow } from '../_shared/mappers.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const admin = createServiceRoleClient();
    const { data, error } = await withTimeout(
      admin
        .from('teams')
        .select('id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club')
        .order('name_ar'),
      8000,
    );
    if (error) throw error;

    return jsonResponse((data ?? []).map((row) => mapTeam(row as DbTeamRow)));
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load teams', 500);
  }
});
