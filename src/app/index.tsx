import NetInfo from '@react-native-community/netinfo';
import { Redirect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ErrorState } from '@/components/ErrorState';
import { loadRemoteConfig } from '@/lib/remoteConfig';
import { useAuthStore } from '@/stores/useAuthStore';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';

type InitState = 'loading' | 'ready' | 'error';

/**
 * Splash / app-initialization gate (product screen #1): waits for cached-settings hydration,
 * auth-session resolution, and remote config, then redirects into the tab navigator. Offline and
 * failed-initialization states are handled explicitly rather than silently hanging.
 */
export default function SplashGate() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [state, setState] = useState<InitState>('loading');
  const [attempt, setAttempt] = useState(0);

  const settingsHydrated = useSettingsStore((s) => s.hasHydrated);
  const favoritesHydrated = useFavoritesStore((s) => s.hasHydrated);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const netState = await NetInfo.fetch();
        const isOffline = netState.isConnected === false || netState.isInternetReachable === false;

        // Cached settings/favorites hydrate from AsyncStorage in the background (see the
        // zustand persist stores); we just wait for them here, with a timeout so a corrupted
        // AsyncStorage entry can never hang the splash screen forever.
        await waitFor(() => useSettingsStore.getState().hasHydrated && useFavoritesStore.getState().hasHydrated, 4000);

        if (!isOffline) {
          await loadRemoteConfig();
        }

        // Auth resolution is handled by useAuthBootstrap in the root layout; wait briefly for it
        // to leave 'initializing' so downstream screens don't flash a signed-out state.
        await waitFor(() => useAuthStore.getState().status !== 'initializing', 3000);

        if (!cancelled) setState('ready');
      } catch {
        if (!cancelled) setState('error');
      } finally {
        await SplashScreen.hideAsync().catch(() => undefined);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (state === 'error') {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ErrorState
          message={t('errors.generic')}
          onRetry={() => {
            setState('loading');
            setAttempt((n) => n + 1);
          }}
        />
      </View>
    );
  }

  if (state === 'ready') {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[theme.typography.title1, { color: theme.colors.accent }]}>{t('common.appName')}</Text>
      <ActivityIndicator size="small" color={theme.colors.accent} style={styles.spinner} />
      {settingsHydrated && favoritesHydrated ? null : (
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{t('common.loading')}</Text>
      )}
    </View>
  );
}

function waitFor(predicate: () => boolean, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const start = Date.now();
    const check = () => {
      if (predicate() || Date.now() - start > timeoutMs) {
        resolve();
        return;
      }
      setTimeout(check, 50);
    };
    check();
  });
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  spinner: {
    marginTop: 8,
  },
});
