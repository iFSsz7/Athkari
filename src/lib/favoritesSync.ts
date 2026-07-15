import { supabase } from '@/lib/supabase';
import { mergeFavoriteTeamIds, useFavoritesStore } from '@/stores/useFavoritesStore';

/**
 * Guest-to-user favorites merge (union strategy — see stores/useFavoritesStore.ts). Called once
 * right after a successful sign-in so on-device favorites are never silently lost.
 */
export async function syncFavoritesOnSignIn(userId: string): Promise<void> {
  if (!supabase) return;

  const { data, error } = await supabase.from('user_favorite_teams').select('team_id').eq('user_id', userId);
  if (error) throw error;

  const serverTeamIds = (data ?? []).map((row) => row.team_id as string);
  const guestTeamIds = useFavoritesStore.getState().teamIds;
  const merged = mergeFavoriteTeamIds(guestTeamIds, serverTeamIds);

  const missingOnServer = merged.filter((id) => !serverTeamIds.includes(id));
  if (missingOnServer.length > 0) {
    const { error: insertError } = await supabase
      .from('user_favorite_teams')
      .insert(missingOnServer.map((teamId) => ({ user_id: userId, team_id: teamId })));
    if (insertError) throw insertError;
  }

  useFavoritesStore.getState().replaceAll(merged);
}
