import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, textAlign: 'center' }]}>
        {message ?? t('errors.generic')}
      </Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={t('common.retry')}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: theme.colors.accent,
              borderRadius: theme.radii.md,
              opacity: pressed ? 0.8 : 1,
              minHeight: minTouchTarget,
            },
          ]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textInverse }]}>{t('common.retry')}</Text>
        </Pressable>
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
    gap: 12,
  },
  button: {
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
