import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FavoriteButton } from '@/components/FavoriteButton';
import { MatchCard } from '@/components/MatchCard';
import { TeamBadge } from '@/components/TeamBadge';
import { useTeamDetails, useTeamFixtures } from '@/hooks/useTeamDetails';
import type { SupportedLocale } from '@/lib/dateTime';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

interface FavoriteTeamSectionProps {
  teamId: string;
  locale: SupportedLocale;
}

export function FavoriteTeamSection({ teamId, locale }: FavoriteTeamSectionProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const team = useTeamDetails(teamId);
  const fixtures = useTeamFixtures(teamId);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  if (!team.data) return null;
  const name = locale === 'ar' ? team.data.name.ar : team.data.name.en;

  return (
    <View style={[styles.container, { borderColor: theme.colors.border, borderRadius: theme.radii.lg }]}>
      <Pressable style={styles.header} onPress={() => router.push(`/team/${teamId}`)} accessibilityRole="button">
        <TeamBadge teamId={team.data.id} name={team.data.name} size="md" locale={locale} />
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, flex: 1 }]}>{name}</Text>
        <FavoriteButton isFavorite size="sm" onToggle={() => toggleFavorite(teamId)} />
      </Pressable>

      {fixtures.data?.upcoming[0] ? (
        <View style={styles.section}>
          <Text style={[theme.typography.micro, { color: theme.colors.textMuted }]}>
            {t('favorites.upcomingForFavorites')}
          </Text>
          <MatchCard
            fixture={fixtures.data.upcoming[0]}
            locale={locale}
            onPress={(id) => router.push(`/match/${id}`)}
            showStadium={false}
          />
        </View>
      ) : null}

      {fixtures.data?.past[0] ? (
        <View style={styles.section}>
          <Text style={[theme.typography.micro, { color: theme.colors.textMuted }]}>
            {t('favorites.recentForFavorites')}
          </Text>
          <MatchCard
            fixture={fixtures.data.past[0]}
            locale={locale}
            onPress={(id) => router.push(`/match/${id}`)}
            showStadium={false}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  section: {
    gap: 6,
  },
});
