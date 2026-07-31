import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Wires TanStack Query's focus/online managers to React Native's AppState/NetInfo instead of the
 * browser defaults, so queries pause in the background and resume (with a refetch) when the app
 * returns to the foreground or the network comes back — see ARCHITECTURE.md §5.
 */
export function useReactQueryNativeSetup() {
  useEffect(() => {
    const onAppStateChange = (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active');
    };
    const subscription = AppState.addEventListener('change', onAppStateChange);

    // TanStack Query owns this listener's lifecycle for the app's lifetime (it replaces any
    // prior listener internally if setEventListener is called again), so there's no unsubscribe
    // handle to store here — only the AppState subscription needs its own cleanup.
    onlineManager.setEventListener((setOnline) => {
      return NetInfo.addEventListener((state) => {
        setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
      });
    });

    return () => {
      subscription.remove();
    };
  }, []);
}
