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
      admin
        .from('fixture_events')
        .select(
          'id, fixture_id, team_id, type, minute, added_time, detail, player:players!fixture_events_player_id_fkey(id, name_ar, name_en), related_player:players!fixture_events_related_player_id_fkey(id, name_ar, name_en)',
        )
        .eq('fixture_id', fixtureId)
        .order('minute', { ascending: true }),
      8000,
    );
    if (error) throw error;

    const events = (data ?? []).map((row: Record<string, unknown>) => ({
      id: row.id,
      fixture_id: row.fixture_id,
      team_id: row.team_id,
      type: row.type,
      minute: row.minute,
      added_time: row.added_time,
      detail: row.detail,
      player: row.player
        ? {
            id: (row.player as Record<string, unknown>).id,
            name: { ar: (row.player as any).name_ar, en: (row.player as any).name_en },
          }
        : null,
      related_player: row.related_player
        ? {
            id: (row.related_player as any).id,
            name: { ar: (row.related_player as any).name_ar, en: (row.related_player as any).name_en },
          }
        : null,
    }));

    return jsonResponse(events);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load fixture events', 500);
  }
});
