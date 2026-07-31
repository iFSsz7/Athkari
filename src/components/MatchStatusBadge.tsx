import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';
import type { FixtureStatus } from '@/providers/football/types';

interface MatchStatusBadgeProps {
  status: FixtureStatus;
  minute?: number | null;
}

const LIVE_STATUSES: FixtureStatus[] = ['live', 'halftime'];

export function MatchStatusBadge({ status, minute }: MatchStatusBadgeProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const isLive = LIVE_STATUSES.includes(status) && status !== 'halftime';
  const isHalftime = status === 'halftime';

  const label = isLive && minute != null ? t('common.minuteShort', { minute }) : t(`status.${status}`);

  const color = isLive || isHalftime ? theme.colors.live : theme.colors.textSecondary;
  const backgroundColor = isLive || isHalftime ? `${theme.colors.live}1F` : theme.colors.surfaceSelected;

  return (
    <View
      style={[styles.container, { backgroundColor, borderRadius: theme.radii.pill }]}
      accessibilityLabel={isLive ? `${t('status.live')} ${label}` : label}
    >
      {isLive ? <View style={[styles.dot, { backgroundColor: theme.colors.live }]} /> : null}
      <Text style={[theme.typography.captionStrong, { color }]} maxFontSizeMultiplier={1.6}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
