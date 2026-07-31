import { Platform } from 'react-native';

/**
 * Centralized design tokens for the KickOFF brand: dark-first, purple/green accents, thin
 * borders, minimal shadows. See the design reference mockups for the source palette.
 */

export const palette = {
  purple400: '#9B85FF',
  purple500: '#7B5CFF', // primary accent
  purple700: '#5A36E6', // dark purple
  purple900: '#2A1F5C',
  purpleTint: 'rgba(123, 92, 255, 0.16)',

  green400: '#3EE0A0',
  green500: '#00D27A', // primary green
  green700: '#00A45A', // dark green
  green900: '#0B3B27',
  greenTint: 'rgba(0, 210, 122, 0.16)',

  red400: '#F87171',
  red500: '#EF4444', // error / live status
  redTint: 'rgba(239, 68, 68, 0.16)',

  amber400: '#FBBF24',
  amber500: '#F59E0B', // warning
  amberTint: 'rgba(245, 158, 11, 0.16)',

  blue400: '#60A5FA',
  blue500: '#3B82F6', // information / continental qualification default

  successGreen: '#22C55E',

  neutral0: '#FFFFFF',
  neutral50: '#F5F7FA', // primary text (dark mode) / light-mode background
  neutral100: '#E4E7EC',
  neutral200: '#C7CCD1',
  neutral300: '#A1A7B3', // secondary text
  neutral400: '#6B7280', // muted text
  neutral500: '#4B5563',
  neutral700: '#2F3542', // active border
  neutral800: '#242A36', // border
  neutral850: '#18202B', // elevated card
  neutral875: '#141A24', // card background
  neutral900: '#121821', // secondary background
  neutral950: '#0B0F14', // main background
} as const;

/** Gradients — used sparingly (CTA buttons, brand mark, subtle background wash). */
export const gradients = {
  purple: [palette.purple500, palette.purple700] as const,
  green: [palette.green500, palette.green700] as const,
  brand: [palette.purple500, palette.green500] as const,
  background: [palette.neutral875, palette.neutral950] as const,
};

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  backgroundElevated: string;
  surface: string;
  surfaceSelected: string;
  border: string;
  borderActive: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  accent: string;
  accentMuted: string;
  accentSecondary: string;
  toggleActive: string;
  live: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  qualificationDefault: string;
  relegationDefault: string;
  favoriteHighlight: string;
  overlay: string;
}

/** Dark is the primary, mockup-accurate theme. */
export const darkColors: ThemeColors = {
  background: palette.neutral950,
  backgroundElevated: palette.neutral900,
  surface: palette.neutral875,
  surfaceSelected: palette.purpleTint,
  border: palette.neutral800,
  borderActive: palette.neutral700,
  textPrimary: palette.neutral50,
  textSecondary: palette.neutral300,
  textMuted: palette.neutral400,
  textInverse: palette.neutral950,
  accent: palette.purple500,
  accentMuted: palette.purpleTint,
  accentSecondary: palette.green500,
  toggleActive: palette.green500,
  live: palette.red500,
  success: palette.successGreen,
  danger: palette.red500,
  warning: palette.amber500,
  info: palette.blue500,
  qualificationDefault: palette.green500,
  relegationDefault: palette.red500,
  favoriteHighlight: palette.purpleTint,
  overlay: 'rgba(4, 6, 9, 0.72)',
};

/** Light mode keeps the same accents on light surfaces, for the existing appearance toggle. */
export const lightColors: ThemeColors = {
  background: '#F7F8FA',
  backgroundElevated: palette.neutral0,
  surface: palette.neutral0,
  surfaceSelected: palette.purpleTint,
  border: palette.neutral100,
  borderActive: palette.neutral200,
  textPrimary: '#141A24',
  textSecondary: '#4B5563',
  textMuted: '#8B93A1',
  textInverse: palette.neutral0,
  accent: palette.purple500,
  accentMuted: palette.purpleTint,
  accentSecondary: palette.green700,
  toggleActive: palette.green500,
  live: palette.red500,
  success: '#16A34A',
  danger: palette.red500,
  warning: '#D97706',
  info: palette.blue500,
  qualificationDefault: palette.green700,
  relegationDefault: palette.red500,
  favoriteHighlight: palette.purpleTint,
  overlay: 'rgba(11, 15, 20, 0.5)',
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

/** Thin, minimal radii — mockup uses subtle rounding, not heavy pill-everything. */
export const radii = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 20,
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
  ios: {
    sans: 'Cairo_400Regular',
    sansMedium: 'Cairo_600SemiBold',
    sansBold: 'Cairo_700Bold',
    numeric: 'Inter_600SemiBold',
  },
  android: {
    sans: 'Cairo_400Regular',
    sansMedium: 'Cairo_600SemiBold',
    sansBold: 'Cairo_700Bold',
    numeric: 'Inter_600SemiBold',
  },
  default: {
    sans: 'Cairo_400Regular',
    sansMedium: 'Cairo_600SemiBold',
    sansBold: 'Cairo_700Bold',
    numeric: 'Inter_600SemiBold',
  },
});

/** Cairo for Arabic UI text, Inter for scores/numerals — falls back to the system font until useAppFonts() finishes loading. */
export const typography = {
  fontFamily,
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' as const, fontFamily: fontFamily?.sansBold },
  title1: { fontSize: 24, lineHeight: 30, fontWeight: '700' as const, fontFamily: fontFamily?.sansBold },
  title2: { fontSize: 20, lineHeight: 26, fontWeight: '600' as const, fontFamily: fontFamily?.sansMedium },
  title3: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const, fontFamily: fontFamily?.sansMedium },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const, fontFamily: fontFamily?.sans },
  bodyStrong: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const, fontFamily: fontFamily?.sansMedium },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const, fontFamily: fontFamily?.sans },
  captionStrong: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, fontFamily: fontFamily?.sansMedium },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '500' as const, fontFamily: fontFamily?.sans },
  scoreLarge: { fontSize: 28, lineHeight: 32, fontWeight: '700' as const, fontFamily: fontFamily?.numeric },
  scoreMedium: { fontSize: 20, lineHeight: 24, fontWeight: '700' as const, fontFamily: fontFamily?.numeric },
} as const;

/** Minimal shadows only — the mockup relies on thin borders, not elevation/glow. */
export const shadows = {
  none: {},
  card: {},
  elevated: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOpacity: 0.2,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 3 },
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
