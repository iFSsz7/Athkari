import * as Notifications from 'expo-notifications';

/**
 * Development-only helper to fire a local test notification, exercising the same foreground
 * presentation + deep-link data shape a real push would use, without needing a live backend.
 * Never call this outside __DEV__ — it must not ship in a production build's reachable code paths.
 */
export async function sendTestLocalNotification(fixtureId = 'fixture-1') {
  if (!__DEV__) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'هدف! (تجريبي)',
      body: 'إشعار تجريبي — الدقيقة 42',
      data: { deepLink: `/match/${fixtureId}` },
    },
    trigger: null,
  });
}
