import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';

interface SectionHeaderProps {
  title: string;
  onSeeAll?: () => void;
}

export function SectionHeader({ title, onSeeAll }: SectionHeaderProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <Text style={[theme.typography.title3, { color: theme.colors.textPrimary }]} maxFontSizeMultiplier={1.6}>
        {title}
      </Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll} accessibilityRole="button" accessibilityLabel={t('common.seeAll')} hitSlop={8}>
          <Text style={[theme.typography.captionStrong, { color: theme.colors.accent }]}>{t('common.seeAll')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
});
