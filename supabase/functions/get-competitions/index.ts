import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';
import { clientKeyFromRequest, isRateLimited, withTimeout } from '../_shared/rateLimit.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;
  if (isRateLimited(clientKeyFromRequest(req), 60, 60_000)) return errorResponse('Too many requests', 429);

  try {
    const admin = createServiceRoleClient();
    const { data: competitionRows, error } = await withTimeout(
      admin
        .from('competitions')
        .select(
          'id, provider_id, name_ar, name_en, short_name_ar, short_name_en, country, logo_url, qualification_rules',
        )
        .eq('is_active', true),
      8000,
    );
    if (error) throw error;

    const { data: currentSeasons } = await admin.from('seasons').select('id, competition_id').eq('is_current', true);
    const currentSeasonByCompetition = new Map(
      (currentSeasons ?? []).map((s: Record<string, unknown>) => [s.competition_id, s.id]),
    );

    const competitions = (competitionRows ?? []).map((row: Record<string, unknown>) => ({
      id: row.id,
      provider_id: row.provider_id,
      name: { ar: row.name_ar, en: row.name_en },
      short_name: { ar: row.short_name_ar ?? row.name_ar, en: row.short_name_en ?? row.name_en },
      country: row.country,
      logo_url: row.logo_url,
      qualification_rules: row.qualification_rules ?? [],
      current_season_id: currentSeasonByCompetition.get(row.id as string) ?? null,
    }));

    return jsonResponse(competitions);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Failed to load competitions', 500);
  }
});
