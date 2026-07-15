import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryClient';
import { getFootballDataProvider } from '@/providers/football';

const TEAM_STALE_MS = 30 * 60_000;

export function useTeamDetails(teamId: string) {
  return useQuery({
    queryKey: queryKeys.teamDetails(teamId),
    queryFn: () => getFootballDataProvider().getTeamDetails(teamId),
    enabled: Boolean(teamId),
    staleTime: TEAM_STALE_MS,
  });
}

export function useTeamFixtures(teamId: string) {
  return useQuery({
    queryKey: queryKeys.teamFixtures(teamId),
    queryFn: () => getFootballDataProvider().getTeamFixtures(teamId),
    enabled: Boolean(teamId),
    staleTime: TEAM_STALE_MS,
  });
}

export function useTeams() {
  return useQuery({
    queryKey: queryKeys.teams,
    queryFn: () => getFootballDataProvider().getTeams(),
    staleTime: TEAM_STALE_MS,
  });
}

export function useCompetitions() {
  return useQuery({
    queryKey: queryKeys.competitions,
    queryFn: () => getFootballDataProvider().getCompetitions(),
    staleTime: TEAM_STALE_MS,
  });
}
