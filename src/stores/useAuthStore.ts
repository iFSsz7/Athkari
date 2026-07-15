import { create } from 'zustand';

export type AuthStatus = 'initializing' | 'guest' | 'authenticated';

interface AuthState {
  status: AuthStatus;
  userId: string | null;
  email: string | null;
  setSession: (session: { userId: string; email: string | null } | null) => void;
}

/**
 * Thin UI-facing mirror of Supabase auth state. The session token itself lives in SecureStore
 * via the Supabase client's storage adapter (see src/lib/supabase.ts) — never here.
 */
export const useAuthStore = create<AuthState>((set) => ({
  status: 'initializing',
  userId: null,
  email: null,
  setSession: (session) =>
    set(
      session
        ? { status: 'authenticated', userId: session.userId, email: session.email }
        : { status: 'guest', userId: null, email: null },
    ),
}));
