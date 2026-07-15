import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { MatchCard } from '@/components/MatchCard';
import { MatchCardSkeleton } from '@/components/LoadingSkeleton';
import { OfflineBanner } from '@/components/OfflineBanner';
import { addDaysToDateKey, formatMatchDayLabel, todayRiyadhDateKey } from '@/lib/dateTime';
import { useFixturesByDate } from '@/hooks/useFixturesByDate';
import type { FixtureStatus } from '@/providers/football/types';
import { useAppTheme } from '@/theme/ThemeProvider';

type StatusFilter = 'all' | 'live' | 'upcoming' | 'completed';

const LIVE_STATUSES: FixtureStatus[] = ['live', 'halftime'];
const COMPLETED_STATUSES: FixtureStatus[] = ['finished'];
const UPCOMING_STATUSES: FixtureStatus[] = ['scheduled'];

export default function MatchesScreen() {
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language === 'en' ? 'en' : 'ar';

  const today = todayRiyadhDateKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const dateStrip = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToDateKey(selectedDate, i - 3)),
    [selectedDate],
  );

  const fixturesQuery = useFixturesByDate(selectedDate);

  const filteredFixtures = useMemo(() => {
    const data = fixturesQuery.data ?? [];
    if (statusFilter === 'live') return data.filter((f) => LIVE_STATUSES.includes(f.status));
    if (statusFilter === 'upcoming') return data.filter((f) => UPCOMING_STATUSES.includes(f.status));
    if (statusFilter === 'completed') return data.filter((f) => COMPLETED_STATUSES.includes(f.status));
    return data;
  }, [fixturesQuery.data, statusFilter]);

  const filters: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: t('common.seeAll') },
    { key: 'live', label: t('matches.live') },
    { key: 'upcoming', label: t('matches.upcoming') },
    { key: 'completed', label: t('matches.completed') },
  ];

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <View style={[styles.header, { borderColor: theme.colors.border }]}>
        <Text style={[theme.typography.title1, { color: theme.colors.textPrimary }]}>{t('matches.title')}</Text>

        <View style={styles.dateStripRow}>
          <Pressable
            onPress={() => setSelectedDate((d) => addDaysToDateKey(d, -7))}
            accessibilityRole="button"
            accessibilityLabel={t('common.retry')}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.textSecondary} />
          </Pressable>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
            {dateStrip.map((dateKey) => {
              const isSelected = dateKey === selectedDate;
              return (
                <Pressable
                  key={dateKey}
                  onPress={() => setSelectedDate(dateKey)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.dateChip,
                    {
                      backgroundColor: isSelected ? theme.colors.accent : theme.colors.surfaceSelected,
                      borderRadius: theme.radii.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.captionStrong,
                      { color: isSelected ? theme.colors.textInverse : theme.colors.textSecondary },
                    ]}
                  >
                    {formatMatchDayLabel(dateKey, locale)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable
            onPress={() => setSelectedDate((d) => addDaysToDateKey(d, 7))}
            accessibilityRole="button"
            accessibilityLabel={t('common.retry')}
            hitSlop={8}
          >
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.filterRow}>
          {filters.map((filter) => {
            const isSelected = statusFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                onPress={() => setStatusFilter(filter.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.filterChip,
                  {
                    borderColor: isSelected ? theme.colors.accent : theme.colors.border,
                    backgroundColor: isSelected ? theme.colors.accentMuted : 'transparent',
                    borderRadius: theme.radii.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    { color: isSelected ? theme.colors.accent : theme.colors.textSecondary },
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {fixturesQuery.isError && !fixturesQuery.data ? (
        <ErrorState onRetry={() => fixturesQuery.refetch()} />
      ) : fixturesQuery.isLoading ? (
        <View style={{ padding: 16, gap: 10 }}>
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </View>
      ) : (
        <FlatList
          data={filteredFixtures}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={fixturesQuery.isRefetching}
              onRefresh={fixturesQuery.refetch}
              tintColor={theme.colors.accent}
            />
          }
          renderItem={({ item }) => (
            <MatchCard fixture={item} locale={locale} onPress={(id) => router.push(`/match/${id}`)} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListEmptyComponent={<EmptyState title={t('matches.emptyDay')} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    padding: 16,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dateStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginEnd: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  listContent: {
    padding: 16,
  },
});
