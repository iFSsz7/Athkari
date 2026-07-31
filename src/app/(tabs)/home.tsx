import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { KickoffLogo } from '@/components/KickoffLogo';
import { MatchCard } from '@/components/MatchCard';
import { MatchCardSkeleton } from '@/components/LoadingSkeleton';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SectionHeader } from '@/components/SectionHeader';
import { StandingsTable } from '@/components/StandingsTable';
import { TeamBadge } from '@/components/TeamBadge';
import { addDaysToDateKey, formatRelativeUpdatedAt, todayRiyadhDateKey } from '@/lib/dateTime';
import { useFixturesByDate } from '@/hooks/useFixturesByDate';
import { useLiveFixtures } from '@/hooks/useLiveFixtures';
import { useStandings } from '@/hooks/useStandings';
import { useCompetitions, useTeamDetails } from '@/hooks/useTeamDetails';
import { mockSeasonId } from '@/providers/football';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function HomeScreen() {
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language === 'en' ? 'en' : 'ar';
  const [refreshing, setRefreshing] = useState(false);

  const today = todayRiyadhDateKey();
  const yesterday = addDaysToDateKey(today, -1);
  const tomorrow = addDaysToDateKey(today, 1);

  const live = useLiveFixtures();
  const todayQuery = useFixturesByDate(today);
  const yesterdayQuery = useFixturesByDate(yesterday);
  const tomorrowQuery = useFixturesByDate(tomorrow);
  const standings = useStandings(mockSeasonId);
  const competitions = useCompetitions();
  const competitionLabel = competitions.data?.[0]
    ? locale === 'ar'
      ? competitions.data[0].name.ar
      : competitions.data[0].name.en
    : undefined;

  const favoriteTeamIds = useFavoritesStore((s) => s.teamIds);
  const favoriteTeamId = favoriteTeamIds[0];
  const favoriteTeam = useTeamDetails(favoriteTeamId ?? '');

  const recentResults = useMemo(() => {
    const finishedToday = (todayQuery.data ?? []).filter((f) => f.status === 'finished');
    const finishedYesterday = (yesterdayQuery.data ?? []).filter((f) => f.status === 'finished');
    return [...finishedToday, ...finishedYesterday]
      .sort((a, b) => new Date(b.kickoffAt).getTime() - new Date(a.kickoffAt).getTime())
      .slice(0, 3);
  }, [todayQuery.data, yesterdayQuery.data]);

  const upcomingMatches = useMemo(() => {
    const scheduledToday = (todayQuery.data ?? []).filter((f) => f.status === 'scheduled');
    const scheduledTomorrow = (tomorrowQuery.data ?? []).filter((f) => f.status === 'scheduled');
    return [...scheduledToday, ...scheduledTomorrow]
      .sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime())
      .slice(0, 3);
  }, [todayQuery.data, tomorrowQuery.data]);

  const isInitialLoading = todayQuery.isLoading && live.isLoading && standings.isLoading;
  const hasError = todayQuery.isError || live.isError || standings.isError;
  const lastUpdatedAt = todayQuery.dataUpdatedAt || live.dataUpdatedAt;

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      live.refetch(),
      todayQuery.refetch(),
      yesterdayQuery.refetch(),
      tomorrowQuery.refetch(),
      standings.refetch(),
    ]);
    setRefreshing(false);
  };

  if (hasError && !todayQuery.data) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
        <ErrorState onRetry={onRefresh} />
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />
        }
      >
        <View style={styles.headerRow}>
          <View style={styles.headerBrand}>
            <KickoffLogo size={28} />
            <Text style={[theme.typography.title2, { color: theme.colors.textPrimary }]}>{t('common.appName')}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/more/notifications')}
            accessibilityRole="button"
            accessibilityLabel={t('notifications.title')}
            hitSlop={8}
          >
            <Ionicons name="notifications-outline" size={22} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
        {lastUpdatedAt ? (
          <Text style={[theme.typography.micro, { color: theme.colors.textMuted }]}>
            {t('common.lastUpdated', { time: formatRelativeUpdatedAt(new Date(lastUpdatedAt).toISOString(), locale) })}
          </Text>
        ) : null}

        {favoriteTeam.data ? (
          <View
            style={[
              styles.favoriteCard,
              { backgroundColor: theme.colors.favoriteHighlight, borderRadius: theme.radii.lg },
            ]}
          >
            <TeamBadge teamId={favoriteTeam.data.id} name={favoriteTeam.data.name} size="lg" locale={locale} />
            <View style={{ flex: 1 }}>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {t('home.favoriteTeam')}
              </Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {locale === 'ar' ? favoriteTeam.data.name.ar : favoriteTeam.data.name.en}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={t('home.liveNow')} />
          {live.isLoading ? (
            <MatchCardSkeleton />
          ) : live.data && live.data.length > 0 ? (
            <View style={styles.cardList}>
              <MatchCard
                fixture={live.data[0]}
                locale={locale}
                variant="featured"
                competitionLabel={competitionLabel}
                onPress={(id) => router.push(`/match/${id}`)}
              />
              {live.data.slice(1).map((fixture) => (
                <MatchCard
                  key={fixture.id}
                  fixture={fixture}
                  locale={locale}
                  onPress={(id) => router.push(`/match/${id}`)}
                />
              ))}
            </View>
          ) : (
            <EmptyState title={t('home.emptyToday')} />
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader title={t('home.todayMatches')} onSeeAll={() => router.push('/(tabs)/matches')} />
          {isInitialLoading ? (
            <MatchCardSkeleton />
          ) : todayQuery.data && todayQuery.data.length > 0 ? (
            <View style={styles.cardList}>
              {todayQuery.data.slice(0, 4).map((fixture) => (
                <MatchCard
                  key={fixture.id}
                  fixture={fixture}
                  locale={locale}
                  onPress={(id) => router.push(`/match/${id}`)}
                />
              ))}
            </View>
          ) : (
            <EmptyState title={t('home.emptyToday')} />
          )}
        </View>

        {upcomingMatches.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={t('home.upcomingMatches')} onSeeAll={() => router.push('/(tabs)/matches')} />
            <View style={styles.cardList}>
              {upcomingMatches.map((fixture) => (
                <MatchCard
                  key={fixture.id}
                  fixture={fixture}
                  locale={locale}
                  onPress={(id) => router.push(`/match/${id}`)}
                />
              ))}
            </View>
          </View>
        ) : null}

        {recentResults.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title={t('home.recentResults')} onSeeAll={() => router.push('/(tabs)/matches')} />
            <View style={styles.cardList}>
              {recentResults.map((fixture) => (
                <MatchCard
                  key={fixture.id}
                  fixture={fixture}
                  locale={locale}
                  onPress={(id) => router.push(`/match/${id}`)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={t('home.topOfTable')} onSeeAll={() => router.push('/(tabs)/standings')} />
          {standings.data ? (
            <StandingsTable
              rows={standings.data.slice(0, 4)}
              competition={null}
              favoriteTeamIds={favoriteTeamIds}
              locale={locale}
              onPressTeam={(teamId) => router.push(`/team/${teamId}`)}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  section: { marginTop: 20 },
  cardList: { gap: 10 },
  favoriteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginTop: 12,
  },
});
