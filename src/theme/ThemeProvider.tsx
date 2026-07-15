import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, useColorScheme as useSystemColorScheme } from 'react-native';

import { useSettingsStore } from '@/stores/useSettingsStore';
import {
  darkColors,
  lightColors,
  radii,
  shadows,
  spacing,
  typography,
  type ThemeColors,
  type ThemeMode,
} from '@/theme/tokens';

export interface AppTheme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  shadows: typeof shadows;
  reduceMotionEnabled: boolean;
}

const ThemeContext = createContext<AppTheme | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useSystemColorScheme();
  const appearance = useSettingsStore((state) => state.appearance);
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduceMotionEnabled(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotionEnabled);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const mode: ThemeMode = appearance === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : appearance;

  const theme = useMemo<AppTheme>(
    () => ({
      mode,
      colors: mode === 'dark' ? darkColors : lightColors,
      spacing,
      radii,
      typography,
      shadows,
      reduceMotionEnabled,
    }),
    [mode, reduceMotionEnabled],
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return theme;
}
