import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';

import { useNotificationPreferencesStore } from '@/stores/useNotificationPreferencesStore';

export type PermissionState = 'unknown' | 'granted' | 'denied' | 'undetermined';

export function useNotificationPermissions() {
  const [permission, setPermission] = useState<PermissionState>('unknown');
  const setPermissionGranted = useNotificationPreferencesStore((s) => s.setPermissionGranted);

  const refresh = useCallback(async () => {
    const { status } = await Notifications.getPermissionsAsync();
    const resolved: PermissionState =
      status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined';
    setPermission(resolved);
    setPermissionGranted(resolved === 'granted');
    return resolved;
  }, [setPermissionGranted]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const requestPermission = useCallback(async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    const resolved: PermissionState = status === 'granted' ? 'granted' : 'denied';
    setPermission(resolved);
    setPermissionGranted(resolved === 'granted');
    return resolved;
  }, [setPermissionGranted]);

  return { permission, requestPermission, refresh };
}
