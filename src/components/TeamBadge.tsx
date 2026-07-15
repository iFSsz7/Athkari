import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import type { LocalizedText } from '@/providers/football/types';
import { palette } from '@/theme/tokens';

const PLACEHOLDER_COLORS = [
  palette.purple500,
  palette.green500,
  palette.blue400,
  palette.amber500,
  palette.red500,
  palette.green700,
  palette.neutral500,
];

function colorForId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return PLACEHOLDER_COLORS[hash % PLACEHOLDER_COLORS.length];
}

function initialsFor(name: string): string {
  const trimmed = name.trim();
  return trimmed.slice(0, 2).toUpperCase();
}

export type TeamBadgeSize = 'sm' | 'md' | 'lg';

const SIZE_MAP: Record<TeamBadgeSize, number> = { sm: 24, md: 36, lg: 56 };

interface TeamBadgeProps {
  teamId: string;
  name: LocalizedText;
  badgeUrl?: string | null;
  size?: TeamBadgeSize;
  locale?: 'ar' | 'en';
}

/**
 * Renders a licensed badge image when `badgeUrl` is provided; otherwise an original,
 * deterministically-colored initials placeholder. No club crest artwork ships with this build —
 * see PRIVACY_AND_LICENSING_CHECKLIST.md.
 */
export function TeamBadge({ teamId, name, badgeUrl, size = 'md', locale = 'ar' }: TeamBadgeProps) {
  const theme = useAppTheme();
  const dimension = SIZE_MAP[size];
  const label = locale === 'ar' ? name.ar : name.en;

  if (badgeUrl) {
    return (
      <Image
        source={{ uri: badgeUrl }}
        style={{ width: dimension, height: dimension, borderRadius: theme.radii.sm }}
        accessibilityLabel={label}
        contentFit="contain"
      />
    );
  }

  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="image"
      style={[
        styles.placeholder,
        { width: dimension, height: dimension, borderRadius: dimension / 2, backgroundColor: colorForId(teamId) },
      ]}
    >
      <Text style={[styles.initials, { fontSize: dimension * 0.38 }]} maxFontSizeMultiplier={1.4}>
        {initialsFor(label)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: palette.neutral0,
    fontWeight: '700',
  },
});
