import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { FavoriteButton } from '@/components/FavoriteButton';
import { FavoriteTeamSection } from '@/components/FavoriteTeamSection';
import { SectionHeader } from '@/components/SectionHeader';
import { TeamBadge } from '@/components/TeamBadge';
import { useTeams } from '@/hooks/useTeamDetails';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function FavoritesScreen() {
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en' : 'ar';

  const favoriteTeamIds = useFavoritesStore((s) => s.teamIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const teams = useTeams();

  const otherTeams = (teams.data ?? []).filter((team) => !favoriteTeamIds.includes(team.id));

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[theme.typography.title1, { color: theme.colors.textPrimary }]}>{t('favorites.title')}</Text>

        {favoriteTeamIds.length === 0 ? (
          <EmptyState
            title={t('favorites.empty')}
            message={t('favorites.emptyHint')}
            icon={<Ionicons name="star-outline" size={40} color={theme.colors.textMuted} />}
          />
        ) : (
          <View style={styles.sectionList}>
            {favoriteTeamIds.map((teamId) => (
              <FavoriteTeamSection key={teamId} teamId={teamId} locale={locale} />
            ))}
          </View>
        )}

        <View style={styles.section}>
          <SectionHeader title={t('favorites.addTeam')} />
          <View style={styles.teamGrid}>
            {otherTeams.map((team) => (
              <View
                key={team.id}
                style={[styles.teamChip, { borderColor: theme.colors.border, borderRadius: theme.radii.md }]}
              >
                <TeamBadge teamId={team.id} name={team.name} size="sm" locale={locale} />
                <Text
                  style={[theme.typography.caption, { color: theme.colors.textPrimary, flex: 1 }]}
                  numberOfLines={1}
                >
                  {locale === 'ar' ? team.name.ar : team.name.en}
                </Text>
                <FavoriteButton isFavorite={false} size="sm" onToggle={() => toggleFavorite(team.id)} />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 8 },
  sectionList: { gap: 12, marginTop: 16 },
  section: { marginTop: 24 },
  teamGrid: { gap: 8 },
  teamChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
