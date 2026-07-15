import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { preferencesStorage } from '@/lib/storage';

export interface NotificationPreferences {
  matchStartingSoon: boolean;
  matchStarted: boolean;
  goal: boolean;
  redCard: boolean;
  halftime: boolean;
  fulltime: boolean;
  lineupAvailable: boolean;
  matchPostponed: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  matchStartingSoon: true,
  matchStarted: true,
  goal: true,
  redCard: true,
  halftime: false,
  fulltime: true,
  lineupAvailable: false,
  matchPostponed: true,
};

interface NotificationPreferencesState {
  global: NotificationPreferences;
  /** Per-team overrides — a missing key means "inherit global". */
  perTeam: Record<string, Partial<NotificationPreferences>>;
  permissionGranted: boolean;
  setGlobalPreference: (key: keyof NotificationPreferences, value: boolean) => void;
  setTeamPreference: (teamId: string, key: keyof NotificationPreferences, value: boolean) => void;
  clearTeamOverrides: (teamId: string) => void;
  setPermissionGranted: (granted: boolean) => void;
}

export const useNotificationPreferencesStore = create<NotificationPreferencesState>()(
  persist(
    (set) => ({
      global: DEFAULT_NOTIFICATION_PREFERENCES,
      perTeam: {},
      permissionGranted: false,
      setGlobalPreference: (key, value) => set((state) => ({ global: { ...state.global, [key]: value } })),
      setTeamPreference: (teamId, key, value) =>
        set((state) => ({
          perTeam: { ...state.perTeam, [teamId]: { ...state.perTeam[teamId], [key]: value } },
        })),
      clearTeamOverrides: (teamId) =>
        set((state) => {
          const next = { ...state.perTeam };
          delete next[teamId];
          return { perTeam: next };
        }),
      setPermissionGranted: (granted) => set({ permissionGranted: granted }),
    }),
    {
      name: 'saudi-match/notification-preferences',
      storage: createJSONStorage(() => preferencesStorage),
    },
  ),
);

/** Resolves the effective preference for a team: per-team override wins, else the global default. */
export function resolveNotificationPreference(
  global: NotificationPreferences,
  teamOverride: Partial<NotificationPreferences> | undefined,
  key: keyof NotificationPreferences,
): boolean {
  return teamOverride?.[key] ?? global[key];
}
