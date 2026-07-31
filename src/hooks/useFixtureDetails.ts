import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryClient';
import { getFootballDataProvider } from '@/providers/football';

const LIVE_POLL_MS = 15_000;

export function useFixtureDetails(fixtureId: string) {
  return useQuery({
    queryKey: queryKeys.fixtureDetails(fixtureId),
    queryFn: () => getFootballDataProvider().getFixtureDetails(fixtureId),
    enabled: Boolean(fixtureId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'live' || status === 'halftime' ? LIVE_POLL_MS : false;
    },
  });
}
