import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const { fixtureId } = await req.json().catch(() => ({}));
    if (!fixtureId || typeof fixtureId !== 'string') return errorResponse('fixtureId is required');

    const admin = createServiceRoleClient();
    const { data, error } = await withTimeout(
      admin.from('fixture_statistics').select('*').eq('fixture_id', fixtureId),
      8000,
    );
    if (error) throw error;

    const statistics = (data ?? []).map((row: Record<string, unknown>) => ({
      team_id: row.team_id,
      formation: row.formation,
      possession_pct: row.possession_pct,
      shots_total: row.shots_total,
      shots_on_target: row.shots_on_target,
      corners: row.corners,
      fouls: row.fouls,
      offsides: row.offsides,
      saves: row.saves,
      yellow_cards: row.yellow_cards,
      red_cards: row.red_cards,
    }));

    return jsonResponse(statistics);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load fixture statistics', 500);
  }
});
