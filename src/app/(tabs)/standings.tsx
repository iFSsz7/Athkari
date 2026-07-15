import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ErrorState } from '@/components/ErrorState';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { OfflineBanner } from '@/components/OfflineBanner';
import { StandingsTable } from '@/components/StandingsTable';
import { useStandings } from '@/hooks/useStandings';
import { useCompetitions } from '@/hooks/useTeamDetails';
import { mockSeasonId } from '@/providers/football';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function StandingsScreen() {
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language === 'en' ? 'en' : 'ar';

  const standings = useStandings(mockSeasonId);
  const competitions = useCompetitions();
  const favoriteTeamIds = useFavoritesStore((s) => s.teamIds);

  const competition = competitions.data?.[0] ?? null;

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={standings.isRefetching}
            onRefresh={() => {
              standings.refetch();
              competitions.refetch();
            }}
            tintColor={theme.colors.accent}
          />
        }
      >
        <Text style={[theme.typography.title1, { color: theme.colors.textPrimary }]}>{t('standings.title')}</Text>

        {standings.isError && !standings.data ? (
          <ErrorState onRetry={() => standings.refetch()} />
        ) : standings.isLoading ? (
          <View style={{ gap: 10, marginTop: 16 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <LoadingSkeleton key={i} height={36} />
            ))}
          </View>
        ) : standings.data ? (
          <View style={{ marginTop: 16 }}>
            <StandingsTable
              rows={standings.data}
              competition={competition}
              favoriteTeamIds={favoriteTeamIds}
              locale={locale}
              onPressTeam={(teamId) => router.push(`/team/${teamId}`)}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16 },
});
