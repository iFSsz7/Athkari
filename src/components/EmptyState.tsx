import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';

interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: React.ReactNode;
}

export function EmptyState({ title, message, icon }: EmptyStateProps) {
  const theme = useAppTheme();
  return (
    <View style={styles.container} accessibilityRole="text">
      {icon}
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, textAlign: 'center' }]}>
        {title}
      </Text>
      {message ? (
        <Text
          style={[theme.typography.caption, { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4 }]}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 8,
  },
});
