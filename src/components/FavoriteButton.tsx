import { Pressable, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

interface FavoriteButtonProps {
  isFavorite: boolean;
  onToggle: () => void;
  size?: 'sm' | 'md';
}

export function FavoriteButton({ isFavorite, onToggle, size = 'md' }: FavoriteButtonProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const dimension = size === 'sm' ? 32 : minTouchTarget;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={isFavorite ? t('favorites.remove') : t('favorites.add')}
      accessibilityState={{ selected: isFavorite }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          backgroundColor: isFavorite ? theme.colors.accentMuted : theme.colors.surfaceSelected,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text
        style={{ fontSize: size === 'sm' ? 16 : 20, color: isFavorite ? theme.colors.accent : theme.colors.textMuted }}
      >
        {isFavorite ? '★' : '☆'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
