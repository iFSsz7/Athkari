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
        .from('lineups')
        .select(
          'team_id, role, position, formation_slot, is_captain, player:players(id, name_ar, name_en, position, shirt_number, nationality, photo_url)',
        )
        .eq('fixture_id', fixtureId),
      8000,
    );
    if (error) throw error;

    const byTeam = new Map<string, { team_id: string; formation: null; starters: unknown[]; substitutes: unknown[] }>();
    for (const row of (data ?? []) as Record<string, unknown>[]) {
      const teamId = row.team_id as string;
      if (!byTeam.has(teamId)) byTeam.set(teamId, { team_id: teamId, formation: null, starters: [], substitutes: [] });
      const entry = byTeam.get(teamId)!;
      const playerRow = row.player as Record<string, unknown>;
      const mapped = {
        player: {
          id: playerRow.id,
          name: { ar: playerRow.name_ar, en: playerRow.name_en },
          position: playerRow.position,
          shirt_number: playerRow.shirt_number,
          nationality: playerRow.nationality,
          photo_url: playerRow.photo_url,
        },
        role: row.role,
        position: row.position,
        is_captain: row.is_captain,
        formation_slot: row.formation_slot,
      };
      if (row.role === 'starter') entry.starters.push(mapped);
      else entry.substitutes.push(mapped);
    }

    return jsonResponse(Array.from(byTeam.values()));
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load lineups', 500);
  }
});
