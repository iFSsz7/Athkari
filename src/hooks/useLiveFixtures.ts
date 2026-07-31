import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryClient';
import { getFootballDataProvider } from '@/providers/football';

const LIVE_POLL_MS = 20_000;

export function useLiveFixtures(competitionId?: string) {
  return useQuery({
    queryKey: queryKeys.liveFixtures,
    queryFn: () => getFootballDataProvider().getLiveFixtures(competitionId),
    refetchInterval: (query) => ((query.state.data?.length ?? 0) > 0 ? LIVE_POLL_MS : false),
  });
}
