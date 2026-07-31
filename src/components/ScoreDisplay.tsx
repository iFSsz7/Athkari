import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatKickoffTime, type SupportedLocale } from '@/lib/dateTime';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { FixtureStatus } from '@/providers/football/types';

interface ScoreDisplayProps {
  status: FixtureStatus;
  kickoffAt: string;
  homeScore: number | null;
  awayScore: number | null;
  locale: SupportedLocale;
  size?: 'medium' | 'large';
}

const PLAYED_STATUSES: FixtureStatus[] = ['live', 'halftime', 'finished'];

export function ScoreDisplay({ status, kickoffAt, homeScore, awayScore, locale, size = 'medium' }: ScoreDisplayProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  if (!PLAYED_STATUSES.includes(status) || homeScore == null || awayScore == null) {
    if (status === 'postponed' || status === 'cancelled' || status === 'abandoned') {
      return (
        <Text style={[theme.typography.captionStrong, { color: theme.colors.textMuted }]} maxFontSizeMultiplier={1.6}>
          {t(`status.${status}`)}
        </Text>
      );
    }
    return (
      <Text
        style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}
        maxFontSizeMultiplier={1.6}
        accessibilityLabel={formatKickoffTime(kickoffAt, locale)}
      >
        {formatKickoffTime(kickoffAt, locale)}
      </Text>
    );
  }

  const style = size === 'large' ? theme.typography.scoreLarge : theme.typography.scoreMedium;

  return (
    <View style={styles.row} accessibilityLabel={`${homeScore} ${t('common.vs')} ${awayScore}`}>
      <Text style={[style, { color: theme.colors.textPrimary }]} maxFontSizeMultiplier={1.4}>
        {homeScore}
      </Text>
      <Text style={[style, { color: theme.colors.textMuted, marginHorizontal: 6 }]} maxFontSizeMultiplier={1.4}>
        -
      </Text>
      <Text style={[style, { color: theme.colors.textPrimary }]} maxFontSizeMultiplier={1.4}>
        {awayScore}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
