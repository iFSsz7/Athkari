import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Shows notifications as a banner + plays a sound even while the app is in the foreground. Not supported on web. */
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}
