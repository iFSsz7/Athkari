import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { FavoriteButton } from '@/components/FavoriteButton';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { MatchCard } from '@/components/MatchCard';
import { SectionHeader } from '@/components/SectionHeader';
import { TeamBadge } from '@/components/TeamBadge';
import { useTeamDetails, useTeamFixtures } from '@/hooks/useTeamDetails';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function TeamDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language === 'en' ? 'en' : 'ar';

  const team = useTeamDetails(id ?? '');
  const fixtures = useTeamFixtures(id ?? '');
  const isFavorite = useFavoritesStore((s) => s.isFavorite(id ?? ''));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  if (team.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 16, gap: 12 }}>
        <LoadingSkeleton height={100} />
      </View>
    );
  }

  if (team.isError || !team.data) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <ErrorState onRetry={() => team.refetch()} />
      </View>
    );
  }

  const data = team.data;

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TeamBadge teamId={data.id} name={data.name} size="lg" locale={locale} />
        <Text style={[theme.typography.title2, { color: theme.colors.textPrimary, marginTop: 8 }]}>
          {locale === 'ar' ? data.name.ar : data.name.en}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {locale === 'ar' ? data.name.en : data.name.ar}
        </Text>

        <View style={styles.metaRow}>
          {data.leaguePosition ? <MetaChip label={t('team.leaguePosition')} value={`#${data.leaguePosition}`} /> : null}
          {data.points != null ? <MetaChip label={t('standings.points')} value={String(data.points)} /> : null}
          {data.foundedYear ? <MetaChip label={t('team.founded')} value={String(data.foundedYear)} /> : null}
        </View>

        {data.venue ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 8 }]}>
            {t('team.stadium')}: {locale === 'ar' ? data.venue.name.ar : data.venue.name.en}
          </Text>
        ) : null}

        <View style={styles.actionsRow}>
          <FavoriteButton isFavorite={isFavorite} onToggle={() => toggleFavorite(data.id)} />
          <Text
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/more/notifications')}
            style={[theme.typography.captionStrong, { color: theme.colors.accent }]}
          >
            {t('team.notificationSettings')}
          </Text>
        </View>
      </View>

      {fixtures.data?.upcoming && fixtures.data.upcoming.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={t('team.upcomingMatches')} />
          <View style={styles.cardList}>
            {fixtures.data.upcoming.map((fixture) => (
              <MatchCard
                key={fixture.id}
                fixture={fixture}
                locale={locale}
                onPress={(fixtureId) => router.push(`/match/${fixtureId}`)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {fixtures.data?.past && fixtures.data.past.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={t('team.previousMatches')} />
          <View style={styles.cardList}>
            {fixtures.data.past.map((fixture) => (
              <MatchCard
                key={fixture.id}
                fixture={fixture}
                locale={locale}
                onPress={(fixtureId) => router.push(`/match/${fixtureId}`)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title={t('team.squad')} />
        {!data.squad || data.squad.length === 0 ? (
          <EmptyState title={t('team.noSquadData')} />
        ) : (
          <View style={[styles.squadCard, { borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
            {data.squad.map((player) => (
              <View key={player.id} style={styles.playerRow}>
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted, width: 28 }]}>
                  {player.shirtNumber ?? ''}
                </Text>
                <Text style={[theme.typography.body, { color: theme.colors.textPrimary, flex: 1 }]}>
                  {locale === 'ar' ? player.name.ar : player.name.en}
                </Text>
                {player.position ? (
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    {player.position}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function MetaChip({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.chip, { backgroundColor: theme.colors.surfaceSelected, borderRadius: theme.radii.md }]}>
      <Text style={[theme.typography.captionStrong, { color: theme.colors.textPrimary }]}>{value}</Text>
      <Text style={[theme.typography.micro, { color: theme.colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  header: { padding: 16, alignItems: 'center' },
  metaRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 16 },
  section: { paddingHorizontal: 16, marginTop: 20 },
  cardList: { gap: 10 },
  squadCard: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12 },
  playerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
});
