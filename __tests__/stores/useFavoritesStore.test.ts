import { act } from '@testing-library/react-native';

import { mergeFavoriteTeamIds, useFavoritesStore } from '@/stores/useFavoritesStore';

describe('useFavoritesStore', () => {
  beforeEach(() => {
    act(() => {
      useFavoritesStore.setState({ teamIds: [], hasHydrated: false });
    });
  });

  it('adds a favorite team without duplicating it', () => {
    act(() => {
      useFavoritesStore.getState().addFavorite('team-hilal');
      useFavoritesStore.getState().addFavorite('team-hilal');
    });
    expect(useFavoritesStore.getState().teamIds).toEqual(['team-hilal']);
  });

  it('removes a favorite team', () => {
    act(() => {
      useFavoritesStore.getState().addFavorite('team-hilal');
      useFavoritesStore.getState().removeFavorite('team-hilal');
    });
    expect(useFavoritesStore.getState().teamIds).toEqual([]);
  });

  it('toggles a favorite team on and off', () => {
    act(() => {
      useFavoritesStore.getState().toggleFavorite('team-nassr');
    });
    expect(useFavoritesStore.getState().isFavorite('team-nassr')).toBe(true);

    act(() => {
      useFavoritesStore.getState().toggleFavorite('team-nassr');
    });
    expect(useFavoritesStore.getState().isFavorite('team-nassr')).toBe(false);
  });

  it('replaceAll de-duplicates its input', () => {
    act(() => {
      useFavoritesStore.getState().replaceAll(['a', 'b', 'a', 'c']);
    });
    expect(useFavoritesStore.getState().teamIds.sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('mergeFavoriteTeamIds (guest-to-user merge)', () => {
  it('unions guest and server favorites without losing either side', () => {
    const merged = mergeFavoriteTeamIds(['team-a', 'team-b'], ['team-b', 'team-c']);
    expect(new Set(merged)).toEqual(new Set(['team-a', 'team-b', 'team-c']));
  });

  it('de-duplicates overlapping favorites', () => {
    const merged = mergeFavoriteTeamIds(['team-a'], ['team-a']);
    expect(merged).toEqual(['team-a']);
  });

  it('returns an empty array when neither side has favorites', () => {
    expect(mergeFavoriteTeamIds([], [])).toEqual([]);
  });

  it('preserves a guest-only favorite when the server has none', () => {
    expect(mergeFavoriteTeamIds(['team-guest-only'], [])).toEqual(['team-guest-only']);
  });
});
