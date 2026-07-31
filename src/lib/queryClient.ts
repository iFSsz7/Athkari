import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 30 * 60_000,
      retry: 2,
      refetchOnWindowFocus: false,
      refetchIntervalInBackground: false,
    },
  },
});

/** Centralized query keys — see ARCHITECTURE.md §3. */
export const queryKeys = {
  competitions: ['competitions'] as const,
  fixturesByDate: (dateKey: string) => ['fixtures', 'by-date', dateKey] as const,
  liveFixtures: ['fixtures', 'live'] as const,
  fixtureDetails: (fixtureId: string) => ['fixtures', 'details', fixtureId] as const,
  standings: (seasonId: string) => ['standings', seasonId] as const,
  teams: ['teams'] as const,
  teamDetails: (teamId: string) => ['teams', 'details', teamId] as const,
  teamFixtures: (teamId: string) => ['teams', 'fixtures', teamId] as const,
};
