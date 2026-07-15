import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { env } from '@/lib/env';
import { secureStorage } from '@/lib/storage';

/**
 * Only constructed when EXPO_PUBLIC_SUPABASE_URL / ANON_KEY are present. In `mock` data mode
 * (the default for this build) auth-dependent features (sign-in, server favorite sync, push
 * token registration) are simply unavailable and UI must check `isSupabaseConfigured` first.
 */
export const isSupabaseConfigured = Boolean(env.EXPO_PUBLIC_SUPABASE_URL && env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(env.EXPO_PUBLIC_SUPABASE_URL as string, env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string, {
      auth: {
        storage: secureStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
