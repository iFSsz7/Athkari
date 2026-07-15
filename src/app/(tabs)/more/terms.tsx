import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';

export default function TermsOfUseScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <Text style={[theme.typography.title2, { color: theme.colors.textPrimary }]}>{t('legal.termsTitle')}</Text>
      <View style={[styles.noticeBox, { backgroundColor: theme.colors.accentMuted, borderRadius: theme.radii.md }]}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{t('legal.draftNotice')}</Text>
      </View>
      <Text style={[theme.typography.body, { color: theme.colors.textPrimary, marginTop: 16 }]}>
        By using Saudi Match (&ldquo;the App&rdquo;) you agree to these draft Terms of Use, provided for testing and
        review purposes only.
        {'\n\n'}
        The App provides football information (fixtures, scores, standings, and related content) for informational
        purposes only. Match data is provided on a best-effort basis; the App does not guarantee accuracy, completeness,
        or availability of any data, and is not affiliated with, endorsed by, or sponsored by the Saudi Pro League or
        any club referenced in the app.
        {'\n\n'}
        The App does not offer betting, gambling, wagering, or odds of any kind.
        {'\n\n'}
        Team and competition names appear as factual sports information; club badges and league marks are not reproduced
        in this build and any future use of licensed assets will follow the rights holder&apos;s terms.
        {'\n\n'}
        You may use the App without creating an account. If you create an account, you are responsible for keeping your
        credentials secure and may request deletion of your account and associated data at any time from Settings.
        {'\n\n'}
        This document must be replaced with a final version reviewed by qualified legal counsel before public release —
        see PRIVACY_AND_LICENSING_CHECKLIST.md in the project repository.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  noticeBox: { padding: 12, marginTop: 12 },
});
