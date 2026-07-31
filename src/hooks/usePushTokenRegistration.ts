import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { getOrCreateDeviceId } from '@/lib/deviceId';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useNotificationPreferencesStore } from '@/stores/useNotificationPreferencesStore';

/**
 * Registers the device's Expo push token with the backend once notification permission is
 * granted. Safe to call unconditionally — it no-ops without a granted permission, a physical
 * device, or a configured Supabase project (mock-mode builds have nothing to register against).
 */
export function usePushTokenRegistration() {
  const permissionGranted = useNotificationPreferencesStore((s) => s.permissionGranted);

  useEffect(() => {
    if (Platform.OS === 'web') return; // Expo push tokens aren't supported on web
    if (!permissionGranted || !isSupabaseConfigured || !supabase) return;
    if (!Device.isDevice) return; // push tokens aren't meaningful on a simulator/emulator

    let cancelled = false;

    async function register() {
      try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        const { data: expoPushToken } = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined,
        );
        if (cancelled) return;

        const deviceIdentifier = await getOrCreateDeviceId();
        const {
          data: { session },
        } = await supabase!.auth.getSession();

        await supabase!.functions.invoke('register-push-token', {
          body: {
            deviceIdentifier,
            platform: Platform.OS === 'ios' ? 'ios' : 'android',
            expoPushToken,
            appVersion: Constants.expoConfig?.version,
          },
          headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
        });
      } catch (error) {
        if (__DEV__) console.warn('[push-token] registration failed:', error);
      }
    }

    register();
    return () => {
      cancelled = true;
    };
  }, [permissionGranted]);
}
