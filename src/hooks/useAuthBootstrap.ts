import { useEffect } from 'react';

import { syncFavoritesOnSignIn } from '@/lib/favoritesSync';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';

/** Initializes the auth session mirror once at app startup. Safe to call when Supabase isn't configured — the app is fully usable as a guest either way. */
export function useAuthBootstrap() {
  const setSession = useAuthStore((state) => state.setSession);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const session = data.session;
      setSession(session ? { userId: session.user.id, email: session.user.email ?? null } : null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session ? { userId: session.user.id, email: session.user.email ?? null } : null);
      if (event === 'SIGNED_IN' && session) {
        syncFavoritesOnSignIn(session.user.id).catch((error) => {
          if (__DEV__) console.warn('[favorites-sync] failed to merge guest favorites:', error);
        });
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [setSession]);
}
