import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { NotificationToggle } from '@/components/NotificationToggle';
import { useNotificationPermissions } from '@/hooks/useNotificationPermissions';
import { useTeams } from '@/hooks/useTeamDetails';
import { sendTestLocalNotification } from '@/lib/devNotifications';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import {
  resolveNotificationPreference,
  useNotificationPreferencesStore,
  type NotificationPreferences,
} from '@/stores/useNotificationPreferencesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

const TOGGLE_KEYS: (keyof NotificationPreferences)[] = [
  'matchStartingSoon',
  'matchStarted',
  'goal',
  'redCard',
  'halftime',
  'fulltime',
  'lineupAvailable',
  'matchPostponed',
];

export default function NotificationsScreen() {
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en' : 'ar';
  const { permission, requestPermission } = useNotificationPermissions();
  const global = useNotificationPreferencesStore((s) => s.global);
  const perTeam = useNotificationPreferencesStore((s) => s.perTeam);
  const setGlobalPreference = useNotificationPreferencesStore((s) => s.setGlobalPreference);
  const setTeamPreference = useNotificationPreferencesStore((s) => s.setTeamPreference);
  const favoriteTeamIds = useFavoritesStore((s) => s.teamIds);
  const teams = useTeams();

  const favoriteTeams = (teams.data ?? []).filter((team) => favoriteTeamIds.includes(team.id));

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      {permission !== 'granted' ? (
        <View
          style={[styles.permissionCard, { backgroundColor: theme.colors.accentMuted, borderRadius: theme.radii.lg }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            {t('notifications.permissionTitle')}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
            {permission === 'denied' ? t('notifications.permissionDenied') : t('notifications.permissionBody')}
          </Text>
          <Text
            accessibilityRole="button"
            onPress={() => (permission === 'denied' ? Linking.openSettings() : requestPermission())}
            style={[theme.typography.bodyStrong, { color: theme.colors.accent, marginTop: 10 }]}
          >
            {t('notifications.enable')}
          </Text>
        </View>
      ) : null}

      <Text style={[theme.typography.title3, { color: theme.colors.textPrimary, marginTop: 20 }]}>
        {t('notifications.global')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radii.lg },
        ]}
      >
        {TOGGLE_KEYS.map((key) => (
          <NotificationToggle
            key={key}
            label={t(`notifications.${key}`)}
            value={global[key]}
            onValueChange={(value) => setGlobalPreference(key, value)}
            disabled={permission !== 'granted'}
          />
        ))}
      </View>

      {favoriteTeams.length > 0 ? (
        <>
          <Text style={[theme.typography.title3, { color: theme.colors.textPrimary, marginTop: 20 }]}>
            {t('notifications.perTeam')}
          </Text>
          {favoriteTeams.map((team) => (
            <View key={team.id} style={styles.teamSection}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                {locale === 'ar' ? team.name.ar : team.name.en}
              </Text>
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radii.lg,
                  },
                ]}
              >
                {TOGGLE_KEYS.map((key) => (
                  <NotificationToggle
                    key={key}
                    label={t(`notifications.${key}`)}
                    value={resolveNotificationPreference(global, perTeam[team.id], key)}
                    onValueChange={(value) => setTeamPreference(team.id, key, value)}
                    disabled={permission !== 'granted'}
                  />
                ))}
              </View>
            </View>
          ))}
        </>
      ) : null}

      {__DEV__ ? (
        <Text
          accessibilityRole="button"
          onPress={() => sendTestLocalNotification()}
          style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 24, textAlign: 'center' }]}
        >
          [Dev] Send test notification
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  permissionCard: { padding: 16 },
  card: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, marginTop: 8 },
  teamSection: { marginTop: 16, gap: 6 },
});
