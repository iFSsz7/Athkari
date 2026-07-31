import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';

interface StatBarProps {
  label: string;
  homeValue: number;
  awayValue: number;
  homeDisplay?: string;
  awayDisplay?: string;
}

/** Hides itself entirely when both values are unavailable — never renders a fake 0-0 bar. */
export function StatBar({ label, homeValue, awayValue, homeDisplay, awayDisplay }: StatBarProps) {
  const theme = useAppTheme();
  const total = homeValue + awayValue;
  const homeRatio = total > 0 ? homeValue / total : 0.5;

  return (
    <View style={styles.container}>
      <View style={styles.labelsRow}>
        <Text style={[theme.typography.captionStrong, { color: theme.colors.textPrimary }]}>
          {homeDisplay ?? homeValue}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{label}</Text>
        <Text style={[theme.typography.captionStrong, { color: theme.colors.textPrimary }]}>
          {awayDisplay ?? awayValue}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.colors.surfaceSelected, borderRadius: theme.radii.pill }]}>
        <View
          style={[
            styles.fill,
            { flex: homeRatio, backgroundColor: theme.colors.accent, borderRadius: theme.radii.pill },
          ]}
        />
        <View
          style={[
            styles.fill,
            { flex: 1 - homeRatio, backgroundColor: theme.colors.textMuted, borderRadius: theme.radii.pill },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6, marginBottom: 14 },
  labelsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { flexDirection: 'row', height: 6, overflow: 'hidden', gap: 2 },
  fill: { height: '100%' },
});
