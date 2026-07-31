import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { mapTeam, mapVenue, type DbTeamRow, type DbVenueRow } from '../_shared/mappers.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const { teamId } = await req.json().catch(() => ({}));
    if (!teamId || typeof teamId !== 'string') return errorResponse('teamId is required');

    const admin = createServiceRoleClient();
    const { data: teamRow, error: teamError } = await withTimeout(
      admin
        .from('teams')
        .select(
          'id, provider_id, name_ar, name_en, short_name_ar, short_name_en, badge_url, is_saudi_club, founded_year, venue:venues(id, name_ar, name_en, city_ar, city_en, capacity)',
        )
        .eq('id', teamId)
        .single(),
      8000,
    );
    if (teamError || !teamRow) return errorResponse('Team not found', 404);

    const { data: standingRow } = await admin
      .from('standings')
      .select('position, points, form, season:seasons!inner(is_current)')
      .eq('team_id', teamId)
      .eq('season.is_current', true)
      .maybeSingle();

    const { data: squadRows } = await admin
      .from('players')
      .select('id, name_ar, name_en, position, shirt_number, nationality, photo_url')
      .eq('team_id', teamId);

    return jsonResponse({
      ...mapTeam(teamRow as unknown as DbTeamRow),
      venue: mapVenue((teamRow as Record<string, unknown>).venue as DbVenueRow | null),
      founded_year: (teamRow as Record<string, unknown>).founded_year ?? null,
      league_position: standingRow?.position ?? null,
      points: standingRow?.points ?? null,
      form: standingRow?.form ? String(standingRow.form).split('') : null,
      squad: (squadRows ?? []).map((row: Record<string, unknown>) => ({
        id: row.id,
        name: { ar: row.name_ar, en: row.name_en },
        position: row.position,
        shirt_number: row.shirt_number,
        nationality: row.nationality,
        photo_url: row.photo_url,
      })),
    });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load team details', 500);
  }
});
