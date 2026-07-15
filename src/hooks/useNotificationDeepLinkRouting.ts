import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { deepLinkToRoute, parseNotificationDeepLink } from '@/lib/notificationDeepLink';

/** Routes the user into the relevant match/team screen when they tap a push notification — both while the app is running and on a cold start from a notification tap. */
export function useNotificationDeepLinkRouting() {
  const router = useRouter();

  useEffect(() => {
    function handleResponse(response: Notifications.NotificationResponse) {
      const deepLink = parseNotificationDeepLink(response.notification.request.content.data?.deepLink);
      if (deepLink) router.push(deepLinkToRoute(deepLink));
    }

    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) handleResponse(response);
    });

    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => subscription.remove();
  }, [router]);
}
