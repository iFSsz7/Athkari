import { env } from '@/lib/env';
import { MockFootballDataProvider } from '@/providers/football/mock/mockProvider';
import { RemoteFootballDataProvider } from '@/providers/football/remote/remoteProvider';
import type { FootballDataProvider } from '@/providers/football/types';

let cachedProvider: FootballDataProvider | null = null;

export function getFootballDataProvider(): FootballDataProvider {
  if (!cachedProvider) {
    cachedProvider =
      env.EXPO_PUBLIC_DATA_MODE === 'remote' ? new RemoteFootballDataProvider() : new MockFootballDataProvider();
  }
  return cachedProvider;
}

export * from '@/providers/football/types';
export { mockCompetitionId, mockSeasonId } from '@/providers/football/mock/data/teamsAndVenues';
