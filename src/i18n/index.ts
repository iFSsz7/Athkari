import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';

import en from '@/i18n/locales/en.json';
import ar from '@/i18n/locales/ar.json';

export type SupportedLanguage = 'ar' | 'en';
export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['ar', 'en'];
export const DEFAULT_LANGUAGE: SupportedLanguage = 'ar';

export function isRtlLanguage(language: SupportedLanguage): boolean {
  return language === 'ar';
}

export function detectDeviceLanguage(): SupportedLanguage {
  const tags = Localization.getLocales();
  const match = tags.find((tag) => SUPPORTED_LANGUAGES.includes(tag.languageCode as SupportedLanguage));
  return (match?.languageCode as SupportedLanguage | undefined) ?? DEFAULT_LANGUAGE;
}

let initialized = false;

/** Idempotent — safe to call once at app startup with the persisted (or detected) language. */
export function initI18n(initialLanguage: SupportedLanguage) {
  if (!initialized) {
    i18n.use(initReactI18next).init({
      resources: {
        ar: { translation: ar },
        en: { translation: en },
      },
      lng: initialLanguage,
      fallbackLng: DEFAULT_LANGUAGE,
      interpolation: { escapeValue: false },
      returnNull: false,
    });
    initialized = true;
  }
  applyRtlLayoutDirection(initialLanguage);
  return i18n;
}

/**
 * React Native only fully applies RTL/LTR layout changes after a fresh JS bundle load, so this
 * flips the native flag for next launch. `didLayoutDirectionChange` tells the caller whether a
 * restart is required for full effect (the settings screen surfaces this to the user).
 */
export function applyRtlLayoutDirection(language: SupportedLanguage): { didLayoutDirectionChange: boolean } {
  const shouldBeRtl = isRtlLanguage(language);
  const didLayoutDirectionChange = I18nManager.isRTL !== shouldBeRtl;
  if (didLayoutDirectionChange) {
    I18nManager.allowRTL(shouldBeRtl);
    I18nManager.forceRTL(shouldBeRtl);
  }
  return { didLayoutDirectionChange };
}

export async function changeAppLanguage(language: SupportedLanguage): Promise<{ didLayoutDirectionChange: boolean }> {
  await i18n.changeLanguage(language);
  return applyRtlLayoutDirection(language);
}

export default i18n;
