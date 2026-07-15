import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthBootstrap } from '@/hooks/useAuthBootstrap';
import { useNotificationDeepLinkRouting } from '@/hooks/useNotificationDeepLinkRouting';
import { usePushTokenRegistration } from '@/hooks/usePushTokenRegistration';
import i18n, { changeAppLanguage, DEFAULT_LANGUAGE, detectDeviceLanguage, initI18n } from '@/i18n';
import { queryClient } from '@/lib/queryClient';
import '@/lib/notificationsConfig';
import { useReactQueryNativeSetup } from '@/lib/reactQueryNativeSetup';
import { preferencesStorage } from '@/lib/storage';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { ThemeProvider, useAppTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Best-effort initial language so first paint isn't blank; synced to the persisted preference
// (or, failing that, the device locale) once AsyncStorage hydration completes below.
initI18n(DEFAULT_LANGUAGE);

const SETTINGS_STORAGE_KEY = 'saudi-match/settings';

/** On a genuinely first launch (no persisted settings yet), seed language from the device locale
 *  instead of always defaulting to Arabic — Arabic remains the default for everyone else. */
function useDetectDeviceLanguageOnFirstLaunch() {
  useEffect(() => {
    let cancelled = false;
    preferencesStorage.getItem(SETTINGS_STORAGE_KEY).then((existing) => {
      if (cancelled || existing) return;
      const detected = detectDeviceLanguage();
      if (detected !== DEFAULT_LANGUAGE) {
        useSettingsStore.getState().setLanguage(detected);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);
}

function useSyncLanguageWithSettings() {
  const language = useSettingsStore((state) => state.language);
  const hasHydrated = useSettingsStore((state) => state.hasHydrated);

  useEffect(() => {
    if (!hasHydrated || i18n.language === language) return;
    changeAppLanguage(language).then(({ didLayoutDirectionChange }) => {
      if (didLayoutDirectionChange) {
        Alert.alert(
          language === 'ar' ? 'إعادة التشغيل مطلوبة' : 'Restart required',
          language === 'ar'
            ? 'أعد تشغيل التطبيق لتطبيق اتجاه الصفحة الجديد بالكامل.'
            : 'Restart the app to fully apply the new layout direction.',
        );
      }
    });
  }, [language, hasHydrated]);
}

function NotificationRouting() {
  useNotificationDeepLinkRouting();
  usePushTokenRegistration();
  return null;
}

function AppStack() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.textPrimary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="match/[id]" options={{ headerShown: true, title: t('matchDetails.screenTitle') }} />
      <Stack.Screen name="team/[id]" options={{ headerShown: true, title: t('team.screenTitle') }} />
    </Stack>
  );
}

export default function RootLayout() {
  useReactQueryNativeSetup();
  useAuthBootstrap();
  useDetectDeviceLanguageOnFirstLaunch();
  useSyncLanguageWithSettings();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <AppStack />
            <NotificationRouting />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
