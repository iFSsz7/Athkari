import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { SupportedLocale } from '@/lib/dateTime';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { FixtureEvent } from '@/providers/football/types';

const ICONS: Record<FixtureEvent['type'], keyof typeof Ionicons.glyphMap> = {
  goal: 'football',
  own_goal: 'football',
  penalty_goal: 'football',
  penalty_missed: 'close-circle-outline',
  yellow_card: 'square',
  second_yellow_card: 'square',
  red_card: 'square',
  substitution: 'swap-horizontal',
  var: 'tv-outline',
  kickoff: 'play-circle-outline',
  halftime: 'pause-circle-outline',
  fulltime: 'flag-outline',
  other: 'ellipse-outline',
};

interface FixtureEventRowProps {
  event: FixtureEvent;
  isHomeTeam: boolean;
  locale: SupportedLocale;
}

export function FixtureEventRow({ event, isHomeTeam, locale }: FixtureEventRowProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const isRed = event.type === 'red_card' || event.type === 'second_yellow_card';
  const isYellow = event.type === 'yellow_card';
  const isGoal = event.type === 'goal' || event.type === 'own_goal' || event.type === 'penalty_goal';
  const iconColor = isRed
    ? theme.colors.danger
    : isYellow
      ? theme.colors.warning
      : isGoal
        ? theme.colors.accentSecondary
        : theme.colors.accent;

  const playerName = event.player ? (locale === 'ar' ? event.player.name.ar : event.player.name.en) : null;
  const relatedName = event.relatedPlayer
    ? locale === 'ar'
      ? event.relatedPlayer.name.ar
      : event.relatedPlayer.name.en
    : null;

  return (
    <View style={[styles.row, isHomeTeam ? styles.rowStart : styles.rowEnd]}>
      {!isHomeTeam ? (
        <EventText event={event} playerName={playerName} relatedName={relatedName} locale={locale} align="end" />
      ) : null}
      <View style={styles.center}>
        <Ionicons name={ICONS[event.type]} size={16} color={iconColor} />
        <Text style={[theme.typography.micro, { color: theme.colors.textMuted }]}>
          {t('common.minuteShort', { minute: event.minute })}
        </Text>
      </View>
      {isHomeTeam ? (
        <EventText event={event} playerName={playerName} relatedName={relatedName} locale={locale} align="start" />
      ) : null}
    </View>
  );
}

function EventText({
  event,
  playerName,
  relatedName,
  locale,
  align,
}: {
  event: FixtureEvent;
  playerName: string | null;
  relatedName: string | null;
  locale: SupportedLocale;
  align: 'start' | 'end';
}) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.textColumn, { alignItems: align === 'start' ? 'flex-start' : 'flex-end' }]}>
      <Text style={[theme.typography.captionStrong, { color: theme.colors.textPrimary }]}>
        {t(`events.${event.type}`)}
      </Text>
      {playerName ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          {playerName}
          {relatedName ? ` (${locale === 'ar' ? 'بدلاً من' : 'for'} ${relatedName})` : ''}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
  },
  rowStart: { justifyContent: 'flex-start' },
  rowEnd: { justifyContent: 'flex-end' },
  center: {
    alignItems: 'center',
    width: 44,
  },
  textColumn: {
    flex: 1,
  },
});
