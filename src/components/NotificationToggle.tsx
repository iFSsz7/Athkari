import { StyleSheet, Switch, Text, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

interface NotificationToggleProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export function NotificationToggle({ label, description, value, onValueChange, disabled }: NotificationToggleProps) {
  const theme = useAppTheme();

  return (
    <View style={styles.row}>
      <View style={styles.textColumn}>
        <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]} maxFontSizeMultiplier={1.8}>
          {label}
        </Text>
        {description ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]} maxFontSizeMultiplier={1.8}>
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ true: theme.colors.toggleActive, false: theme.colors.border }}
        thumbColor={palette.neutral0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
});
