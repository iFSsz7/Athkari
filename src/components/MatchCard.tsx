import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MatchStatusBadge } from '@/components/MatchStatusBadge';
import { ScoreDisplay } from '@/components/ScoreDisplay';
import { TeamBadge } from '@/components/TeamBadge';
import type { SupportedLocale } from '@/lib/dateTime';
import { useAppTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';
import type { Fixture } from '@/providers/football/types';

interface MatchCardProps {
  fixture: Fixture;
  locale: SupportedLocale;
  onPress?: (fixtureId: string) => void;
  showStadium?: boolean;
}

function MatchCardComponent({ fixture, locale, onPress, showStadium = true }: MatchCardProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const homeName = locale === 'ar' ? fixture.home.team.name.ar : fixture.home.team.name.en;
  const awayName = locale === 'ar' ? fixture.away.team.name.ar : fixture.away.team.name.en;
  const venueName = fixture.venue ? (locale === 'ar' ? fixture.venue.name.ar : fixture.venue.name.en) : null;

  const accessibilityLabel = [
    homeName,
    t('common.vs'),
    awayName,
    fixture.home.score != null ? `${fixture.home.score}-${fixture.away.score}` : '',
    t(`status.${fixture.status}`),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={() => onPress?.(fixture.id)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.card,
        theme.shadows.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          opacity: pressed ? 0.85 : 1,
          minHeight: minTouchTarget,
        },
      ]}
    >
      <View style={styles.topRow}>
        <MatchStatusBadge status={fixture.status} minute={fixture.statusMinute} />
        {showStadium && venueName ? (
          <Text
            style={[theme.typography.micro, { color: theme.colors.textMuted }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.6}
          >
            {venueName}
          </Text>
        ) : null}
      </View>

      <View style={styles.matchRow}>
        <View style={styles.teamColumn}>
          <TeamBadge teamId={fixture.home.team.id} name={fixture.home.team.name} size="md" locale={locale} />
          <Text
            style={[theme.typography.captionStrong, { color: theme.colors.textPrimary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.6}
          >
            {homeName}
          </Text>
          {fixture.redCards && fixture.redCards.home > 0 ? <RedCardIndicator count={fixture.redCards.home} /> : null}
        </View>

        <View style={styles.scoreColumn}>
          <ScoreDisplay
            status={fixture.status}
            kickoffAt={fixture.kickoffAt}
            homeScore={fixture.home.score}
            awayScore={fixture.away.score}
            locale={locale}
          />
        </View>

        <View style={styles.teamColumn}>
          <TeamBadge teamId={fixture.away.team.id} name={fixture.away.team.name} size="md" locale={locale} />
          <Text
            style={[theme.typography.captionStrong, { color: theme.colors.textPrimary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.6}
          >
            {awayName}
          </Text>
          {fixture.redCards && fixture.redCards.away > 0 ? <RedCardIndicator count={fixture.redCards.away} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

function RedCardIndicator({ count }: { count: number }) {
  const theme = useAppTheme();
  return (
    <View
      style={[styles.redCard, { backgroundColor: theme.colors.danger }]}
      accessibilityLabel={`${count} red card${count > 1 ? 's' : ''}`}
    >
      {count > 1 ? (
        <Text style={{ color: theme.colors.textInverse, fontSize: 9, fontWeight: '700' }}>{count}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  scoreColumn: {
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redCard: {
    width: 10,
    height: 14,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/**
 * Memoized so a FixturesList re-render (e.g. from a sibling live-match poll) doesn't reconcile
 * every card — only fixtures whose props actually changed re-render. See ARCHITECTURE.md §5.
 */
export const MatchCard = memo(MatchCardComponent);
