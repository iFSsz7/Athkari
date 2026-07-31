import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

/**
 * Service-role client — full RLS bypass, used only inside Edge Functions. Never expose
 * SUPABASE_SERVICE_ROLE_KEY to the mobile client. Set both env vars via:
 *   supabase secrets set SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=...
 * (SUPABASE_URL / SUPABASE_ANON_KEY are already auto-injected by the Supabase platform; only
 * SUPABASE_SERVICE_ROLE_KEY needs to be set explicitly as a secret.)
 */
export function createServiceRoleClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceRoleKey) {
    throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured for this function.');
  }
  return createClient(url, serviceRoleKey, { auth: { persistSession: false } });
}

/** Resolves the calling user's id from the request's Authorization bearer token, or null for an anonymous/guest call. */
export async function getRequestUserId(req: Request, admin: SupabaseClient): Promise<string | null> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}
