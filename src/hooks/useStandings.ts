import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryClient';
import { getFootballDataProvider } from '@/providers/football';

const STANDINGS_POLL_MS = 10 * 60_000;

export function useStandings(seasonId: string) {
  return useQuery({
    queryKey: queryKeys.standings(seasonId),
    queryFn: () => getFootballDataProvider().getStandings(seasonId),
    enabled: Boolean(seasonId),
    refetchInterval: STANDINGS_POLL_MS,
    staleTime: 5 * 60_000,
  });
}
