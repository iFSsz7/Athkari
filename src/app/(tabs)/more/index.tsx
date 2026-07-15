import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSettingsStore, type AppearanceMode } from '@/stores/useSettingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';
import type { SupportedLanguage } from '@/i18n';

function Row({
  label,
  value,
  onPress,
  danger,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, { minHeight: minTouchTarget, opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={[theme.typography.body, { color: danger ? theme.colors.danger : theme.colors.textPrimary }]}>
        {label}
      </Text>
      <View style={styles.rowEnd}>
        {value ? <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{value}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} /> : null}
      </View>
    </Pressable>
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg },
      ]}
    >
      {children}
    </View>
  );
}

export default function MoreScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const appearance = useSettingsStore((s) => s.appearance);
  const setAppearance = useSettingsStore((s) => s.setAppearance);
  const authStatus = useAuthStore((s) => s.status);
  const email = useAuthStore((s) => s.email);

  const appVersion = Constants.expoConfig?.version ?? '0.1.0';

  const languages: { key: SupportedLanguage; label: string }[] = [
    { key: 'ar', label: t('settings.arabic') },
    { key: 'en', label: t('settings.english') },
  ];
  const appearances: { key: AppearanceMode; label: string }[] = [
    { key: 'light', label: t('settings.light') },
    { key: 'dark', label: t('settings.dark') },
    { key: 'system', label: t('settings.system') },
  ];

  const handleSignOut = () => {
    Alert.alert(t('settings.title'), t('settings.signOutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.signOut'), style: 'destructive', onPress: () => supabase?.auth.signOut() },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(t('settings.deleteAccount'), t('settings.deleteAccountConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          // Calls the account-deletion Edge Function once deployed; see NOTIFICATIONS.md / APP_STORE_RELEASE.md.
          Alert.alert(t('errors.generic'));
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <Text style={[theme.typography.title1, { color: theme.colors.textPrimary }]}>{t('settings.title')}</Text>

      <SectionCard>
        <Text style={[theme.typography.captionStrong, { color: theme.colors.textMuted, marginBottom: 4 }]}>
          {t('settings.language')}
        </Text>
        <View style={styles.chipRow}>
          {languages.map((l) => (
            <Pressable
              key={l.key}
              onPress={() => setLanguage(l.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: language === l.key }}
              style={[
                styles.chip,
                {
                  backgroundColor: language === l.key ? theme.colors.accent : theme.colors.surfaceSelected,
                  borderRadius: theme.radii.pill,
                },
              ]}
            >
              <Text style={{ color: language === l.key ? theme.colors.textInverse : theme.colors.textSecondary }}>
                {l.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </SectionCard>

      <SectionCard>
        <Text style={[theme.typography.captionStrong, { color: theme.colors.textMuted, marginBottom: 4 }]}>
          {t('settings.appearance')}
        </Text>
        <View style={styles.chipRow}>
          {appearances.map((a) => (
            <Pressable
              key={a.key}
              onPress={() => setAppearance(a.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: appearance === a.key }}
              style={[
                styles.chip,
                {
                  backgroundColor: appearance === a.key ? theme.colors.accent : theme.colors.surfaceSelected,
                  borderRadius: theme.radii.pill,
                },
              ]}
            >
              <Text style={{ color: appearance === a.key ? theme.colors.textInverse : theme.colors.textSecondary }}>
                {a.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </SectionCard>

      <SectionCard>
        <Row label={t('settings.notifications')} onPress={() => router.push('/(tabs)/more/notifications')} />
        <Row label={t('settings.timezone')} value={t('settings.timezoneValue')} />
      </SectionCard>

      <SectionCard>
        {authStatus === 'authenticated' ? (
          <>
            <Row label={t('settings.account')} value={email ?? undefined} />
            <Row label={t('common.signOut')} onPress={handleSignOut} />
            <Row label={t('settings.deleteAccount')} onPress={handleDeleteAccount} danger />
          </>
        ) : (
          <Row
            label={t('settings.signInPrompt')}
            onPress={() =>
              isSupabaseConfigured ? router.push('/(tabs)/more/sign-in') : Alert.alert(t('errors.generic'))
            }
          />
        )}
      </SectionCard>

      <SectionCard>
        <Row label={t('settings.privacyPolicy')} onPress={() => router.push('/(tabs)/more/privacy')} />
        <Row label={t('settings.termsOfUse')} onPress={() => router.push('/(tabs)/more/terms')} />
        <Row label={t('settings.contactSupport')} onPress={() => Alert.alert(t('settings.contactSupport'))} />
        <Row label={t('settings.dataProvider')} value={t('common.appName')} />
        <Row label={t('settings.appVersion')} value={appVersion} />
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  card: { borderWidth: StyleSheet.hairlineWidth, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8 },
});
