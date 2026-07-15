import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme/ThemeProvider';

export default function PrivacyPolicyScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <Text style={[theme.typography.title2, { color: theme.colors.textPrimary }]}>
        {t('legal.privacyPolicyTitle')}
      </Text>
      <View style={[styles.noticeBox, { backgroundColor: theme.colors.accentMuted, borderRadius: theme.radii.md }]}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{t('legal.draftNotice')}</Text>
      </View>
      <Text style={[theme.typography.body, { color: theme.colors.textPrimary, marginTop: 16 }]}>
        Saudi Match (&ldquo;the App&rdquo;) is a placeholder product name. This draft Privacy Policy exists so the app
        can be reviewed and tested before a final, legally-reviewed policy is published.
        {'\n\n'}
        Data we may collect: device identifier and Expo push token (for match notifications), optional account email
        (Sign in with Apple / email magic link), favorite team selections, and notification preferences. Guest usage
        does not require an account and does not collect personal data beyond an anonymous device identifier used solely
        for push delivery.
        {'\n\n'}
        Data we do not collect: precise location, contacts, payment information, or browsing history outside this app.
        This build includes no betting, gambling, or odds features.
        {'\n\n'}
        Data sharing: match/team/standings data is served by a football data provider via our backend; no personal data
        is shared with that provider. Push notifications are delivered via Expo&apos;s push service.
        {'\n\n'}
        Account deletion: authenticated users can request account deletion from Settings, which removes their profile,
        favorites, and notification preferences.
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
