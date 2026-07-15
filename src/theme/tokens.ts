import { Platform } from 'react-native';

/**
 * Centralized design tokens. Original palette — not derived from any league's or competitor
 * app's brand colors. Primary accent is a deep pitch green paired with a warm amber for live/
 * alert states, tuned separately for light and dark surfaces.
 */

export const palette = {
  green50: '#EAF7EF',
  green100: '#CDEEDA',
  green300: '#63C48D',
  green500: '#1D9A5D', // primary accent
  green600: '#167C4A',
  green700: '#0F5E38',
  green900: '#0A3D25',

  amber400: '#F5A623', // live indicator / warnings
  amber600: '#C97F0C',

  red400: '#F0554A',
  red600: '#C43A30', // red cards, errors

  blue400: '#4C8DFF', // continental qualification default

  neutral0: '#FFFFFF',
  neutral50: '#F7F8F9',
  neutral100: '#EEF0F2',
  neutral200: '#E1E4E8',
  neutral300: '#C7CCD1',
  neutral400: '#9AA1A9',
  neutral500: '#6B7278',
  neutral600: '#4D545A',
  neutral700: '#363C41',
  neutral800: '#22262A',
  neutral900: '#141719',
  neutral950: '#0B0D0E',
} as const;

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  backgroundElevated: string;
  surface: string;
  surfaceSelected: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  accent: string;
  accentMuted: string;
  live: string;
  success: string;
  danger: string;
  warning: string;
  qualificationDefault: string;
  relegationDefault: string;
  favoriteHighlight: string;
  overlay: string;
}

export const lightColors: ThemeColors = {
  background: palette.neutral50,
  backgroundElevated: palette.neutral0,
  surface: palette.neutral0,
  surfaceSelected: palette.green50,
  border: palette.neutral200,
  textPrimary: palette.neutral900,
  textSecondary: palette.neutral600,
  textMuted: palette.neutral400,
  textInverse: palette.neutral0,
  accent: palette.green600,
  accentMuted: palette.green100,
  live: palette.amber600,
  success: palette.green600,
  danger: palette.red600,
  warning: palette.amber600,
  qualificationDefault: palette.blue400,
  relegationDefault: palette.red400,
  favoriteHighlight: palette.green50,
  overlay: 'rgba(11, 13, 14, 0.5)',
};

export const darkColors: ThemeColors = {
  background: palette.neutral950,
  backgroundElevated: palette.neutral900,
  surface: palette.neutral900,
  surfaceSelected: palette.green900,
  border: palette.neutral700,
  textPrimary: palette.neutral0,
  textSecondary: palette.neutral300,
  textMuted: palette.neutral500,
  textInverse: palette.neutral900,
  accent: palette.green300,
  accentMuted: palette.green900,
  live: palette.amber400,
  success: palette.green300,
  danger: palette.red400,
  warning: palette.amber400,
  qualificationDefault: palette.blue400,
  relegationDefault: palette.red400,
  favoriteHighlight: palette.green900,
  overlay: 'rgba(0, 0, 0, 0.65)',
};

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const iconSizes = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

/** Minimum accessible touch target, per Apple HIG (44x44pt). */
export const minTouchTarget = 44;

const fontFamily = Platform.select({
  ios: { sans: 'system-ui', arabicSans: 'system-ui' },
  android: { sans: 'sans-serif', arabicSans: 'sans-serif' },
  default: { sans: 'system-ui', arabicSans: 'system-ui' },
});

export const typography = {
  fontFamily,
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' as const },
  title1: { fontSize: 26, lineHeight: 32, fontWeight: '700' as const },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  title3: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  captionStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '500' as const },
  scoreLarge: { fontSize: 28, lineHeight: 32, fontWeight: '800' as const },
  scoreMedium: { fontSize: 20, lineHeight: 24, fontWeight: '800' as const },
} as const;

export const shadows = {
  none: {},
  card: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
    },
    android: { elevation: 2 },
    default: {},
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOpacity: 0.12,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 6 },
    default: {},
  }),
} as const;

export const opacity = {
  pressed: 0.7,
  disabled: 0.4,
};

export const animation = {
  fast: 150,
  base: 220,
  slow: 320,
};
