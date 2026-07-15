import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';

export default function MoreStackLayout() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.textPrimary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ title: t('notifications.title') }} />
      <Stack.Screen name="privacy" options={{ title: t('legal.privacyPolicyTitle') }} />
      <Stack.Screen name="terms" options={{ title: t('legal.termsTitle') }} />
      <Stack.Screen name="sign-in" options={{ title: t('auth.signInTitle'), presentation: 'modal' }} />
    </Stack>
  );
}
