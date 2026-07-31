import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';

export function useIsOffline(): boolean {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false || state.isInternetReachable === false);
    });
    return unsubscribe;
  }, []);

  return isOffline;
}

export function OfflineBanner() {
  const isOffline = useIsOffline();
  const theme = useAppTheme();
  const { t } = useTranslation();

  if (!isOffline) return null;

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.warning }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={[theme.typography.captionStrong, { color: theme.colors.textInverse }]} maxFontSizeMultiplier={1.6}>
        {t('errors.offlineShowingCached')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
});
