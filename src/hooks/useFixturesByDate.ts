import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryClient';
import { getFootballDataProvider, LIVE_FIXTURE_STATUSES } from '@/providers/football';

const LIVE_POLL_MS = 20_000;
const UPCOMING_POLL_MS = 5 * 60_000;

export function useFixturesByDate(dateKey: string, competitionId?: string) {
  return useQuery({
    queryKey: queryKeys.fixturesByDate(dateKey),
    queryFn: () => getFootballDataProvider().getFixturesByDate(dateKey, competitionId),
    refetchInterval: (query) => {
      const fixtures = query.state.data;
      const hasLive = fixtures?.some((f) => (LIVE_FIXTURE_STATUSES as string[]).includes(f.status));
      return hasLive ? LIVE_POLL_MS : UPCOMING_POLL_MS;
    },
  });
}
