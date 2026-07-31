import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { preferencesStorage } from '@/lib/storage';

interface FavoritesState {
  /** Guest (device-local) favorite team IDs. Once a user signs in, these merge into their
   *  server-side favorites (see mergeGuestFavoritesIntoServer in useFavoritesSync). */
  teamIds: string[];
  hasHydrated: boolean;
  addFavorite: (teamId: string) => void;
  removeFavorite: (teamId: string) => void;
  toggleFavorite: (teamId: string) => void;
  isFavorite: (teamId: string) => boolean;
  replaceAll: (teamIds: string[]) => void;
  _setHasHydrated: (hasHydrated: boolean) => void;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      teamIds: [],
      hasHydrated: false,
      addFavorite: (teamId) =>
        set((state) => (state.teamIds.includes(teamId) ? state : { teamIds: [...state.teamIds, teamId] })),
      removeFavorite: (teamId) => set((state) => ({ teamIds: state.teamIds.filter((id) => id !== teamId) })),
      toggleFavorite: (teamId) => {
        const { teamIds } = get();
        if (teamIds.includes(teamId)) {
          set({ teamIds: teamIds.filter((id) => id !== teamId) });
        } else {
          set({ teamIds: [...teamIds, teamId] });
        }
      },
      isFavorite: (teamId) => get().teamIds.includes(teamId),
      replaceAll: (teamIds) => set({ teamIds: Array.from(new Set(teamIds)) }),
      _setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'saudi-match/favorites',
      storage: createJSONStorage(() => preferencesStorage),
      partialize: (state) => ({ teamIds: state.teamIds }),
      onRehydrateStorage: () => (state) => {
        state?._setHasHydrated(true);
      },
    },
  ),
);

/**
 * Guest-to-user merge strategy (union, no data loss): when a guest with local favorites signs
 * in, the caller should fetch the user's existing server-side favorite team IDs, union them with
 * `useFavoritesStore.getState().teamIds`, write the union back to the server, then call
 * `replaceAll` with the union so the device and server agree. This function is the pure part of
 * that strategy (safe to unit test without any network/Supabase dependency).
 */
export function mergeFavoriteTeamIds(guestTeamIds: string[], serverTeamIds: string[]): string[] {
  return Array.from(new Set([...serverTeamIds, ...guestTeamIds]));
}
