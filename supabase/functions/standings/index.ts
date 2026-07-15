import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { mapTeam, type DbTeamRow } from '../_shared/mappers.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const { seasonId } = await req.json().catch(() => ({}));
    if (!seasonId || typeof seasonId !== 'string') return errorResponse('seasonId is required');

    const admin = createServiceRoleClient();
    const { data, error } = await withTimeout(
      admin
        .from('standings')
        .select(
          'position, played, won, drawn, lost, goals_for, goals_against, points, form, team:teams(id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club)',
        )
        .eq('season_id', seasonId)
        .order('position', { ascending: true }),
      8000,
    );
    if (error) throw error;

    const rows = (data ?? []).map((row: Record<string, unknown>) => ({
      position: row.position,
      team: mapTeam(row.team as DbTeamRow),
      played: row.played,
      won: row.won,
      drawn: row.drawn,
      lost: row.lost,
      goals_for: row.goals_for,
      goals_against: row.goals_against,
      points: row.points,
      form: row.form ? String(row.form).split('') : null,
    }));

    return jsonResponse(rows);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load standings', 500);
  }
});
