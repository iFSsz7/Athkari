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
  /** 'compact' (default) is the single-row list style used across Home/Matches. 'featured' is
   *  the larger stacked card used for Home's live/featured match, with a competition label and
   *  an optional watch-match action. */
  variant?: 'compact' | 'featured';
  competitionLabel?: string;
  onWatchPress?: () => void;
}

function MatchCardComponent({
  fixture,
  locale,
  onPress,
  showStadium = true,
  variant = 'compact',
  competitionLabel,
  onWatchPress,
}: MatchCardProps) {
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

  const cardStyle = [
    styles.card,
    {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radii.lg,
      minHeight: minTouchTarget,
    },
  ];

  if (variant === 'featured') {
    return (
      <View style={[...cardStyle, styles.featuredCard]} accessibilityLabel={accessibilityLabel}>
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
            <TeamBadge teamId={fixture.home.team.id} name={fixture.home.team.name} size="lg" locale={locale} />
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
              size="large"
            />
          </View>

          <View style={styles.teamColumn}>
            <TeamBadge teamId={fixture.away.team.id} name={fixture.away.team.name} size="lg" locale={locale} />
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

        {competitionLabel ? (
          <Text
            style={[theme.typography.caption, { color: theme.colors.textSecondary, textAlign: 'center' }]}
            numberOfLines={1}
          >
            {competitionLabel}
          </Text>
        ) : null}

        <Pressable
          onPress={() => (onWatchPress ? onWatchPress() : onPress?.(fixture.id))}
          accessibilityRole="button"
          accessibilityLabel={t('home.watchMatch')}
          style={({ pressed }) => [
            styles.watchButton,
            {
              backgroundColor: theme.colors.accentMuted,
              borderRadius: theme.radii.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[theme.typography.captionStrong, { color: theme.colors.accent }]}>{t('home.watchMatch')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => onPress?.(fixture.id)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...cardStyle, styles.compactCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.compactSide}>
        <TeamBadge teamId={fixture.home.team.id} name={fixture.home.team.name} size="sm" locale={locale} />
        <Text
          style={[theme.typography.caption, { color: theme.colors.textPrimary, flexShrink: 1 }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
        >
          {homeName}
        </Text>
        {fixture.redCards && fixture.redCards.home > 0 ? <RedCardIndicator count={fixture.redCards.home} /> : null}
      </View>

      <View style={styles.compactCenter}>
        <ScoreDisplay
          status={fixture.status}
          kickoffAt={fixture.kickoffAt}
          homeScore={fixture.home.score}
          awayScore={fixture.away.score}
          locale={locale}
        />
        {fixture.status === 'live' || fixture.status === 'halftime' ? (
          <MatchStatusBadge status={fixture.status} minute={fixture.statusMinute} />
        ) : showStadium && venueName ? (
          <Text
            style={[theme.typography.micro, { color: theme.colors.textMuted, marginTop: 2 }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.4}
          >
            {venueName}
          </Text>
        ) : null}
      </View>

      <View style={[styles.compactSide, styles.compactSideEnd]}>
        {fixture.redCards && fixture.redCards.away > 0 ? <RedCardIndicator count={fixture.redCards.away} /> : null}
        <Text
          style={[theme.typography.caption, { color: theme.colors.textPrimary, flexShrink: 1 }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
        >
          {awayName}
        </Text>
        <TeamBadge teamId={fixture.away.team.id} name={fixture.away.team.name} size="sm" locale={locale} />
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
    borderWidth: 1,
  },
  featuredCard: {
    padding: 12,
    gap: 10,
  },
  compactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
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
  compactSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactSideEnd: {
    justifyContent: 'flex-end',
  },
  compactCenter: {
    alignItems: 'center',
    minWidth: 64,
  },
  redCard: {
    width: 10,
    height: 14,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
});

/**
 * Memoized so a FixturesList re-render (e.g. from a sibling live-match poll) doesn't reconcile
 * every card — only fixtures whose props actually changed re-render. See ARCHITECTURE.md §5.
 */
export const MatchCard = memo(MatchCardComponent);
