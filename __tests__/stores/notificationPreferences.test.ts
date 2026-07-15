import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  resolveNotificationPreference,
} from '@/stores/useNotificationPreferencesStore';

describe('resolveNotificationPreference', () => {
  it('falls back to the global default when there is no per-team override', () => {
    const value = resolveNotificationPreference(DEFAULT_NOTIFICATION_PREFERENCES, undefined, 'goal');
    expect(value).toBe(DEFAULT_NOTIFICATION_PREFERENCES.goal);
  });

  it('falls back to the global default when the team override does not set that key', () => {
    const value = resolveNotificationPreference(DEFAULT_NOTIFICATION_PREFERENCES, { redCard: false }, 'goal');
    expect(value).toBe(DEFAULT_NOTIFICATION_PREFERENCES.goal);
  });

  it('lets a per-team override win over the global default', () => {
    const globalPrefs = { ...DEFAULT_NOTIFICATION_PREFERENCES, goal: true };
    const value = resolveNotificationPreference(globalPrefs, { goal: false }, 'goal');
    expect(value).toBe(false);
  });

  it('lets a per-team override turn something on that is globally off', () => {
    const globalPrefs = { ...DEFAULT_NOTIFICATION_PREFERENCES, halftime: false };
    const value = resolveNotificationPreference(globalPrefs, { halftime: true }, 'halftime');
    expect(value).toBe(true);
  });
});
