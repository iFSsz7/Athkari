import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/db.ts';

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    const admin = createServiceRoleClient();
    const { error, count } = await admin.from('teams').select('id', { count: 'exact', head: true });
    if (error) throw error;

    return jsonResponse({
      status: 'ok',
      time: new Date().toISOString(),
      teamsSeeded: count ?? 0,
    });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Health check failed', 500);
  }
});
