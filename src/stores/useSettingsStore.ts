import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { preferencesStorage } from '@/lib/storage';
import { DEFAULT_LANGUAGE, type SupportedLanguage } from '@/i18n';

export type AppearanceMode = 'light' | 'dark' | 'system';
export type DigitStyle = 'western' | 'arabic';

interface SettingsState {
  language: SupportedLanguage;
  appearance: AppearanceMode;
  digitStyle: DigitStyle;
  hasHydrated: boolean;
  setLanguage: (language: SupportedLanguage) => void;
  setAppearance: (appearance: AppearanceMode) => void;
  setDigitStyle: (digitStyle: DigitStyle) => void;
  _setHasHydrated: (hasHydrated: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE,
      appearance: 'system',
      digitStyle: 'western',
      hasHydrated: false,
      setLanguage: (language) => set({ language }),
      setAppearance: (appearance) => set({ appearance }),
      setDigitStyle: (digitStyle) => set({ digitStyle }),
      _setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'saudi-match/settings',
      storage: createJSONStorage(() => preferencesStorage),
      partialize: (state) => ({
        language: state.language,
        appearance: state.appearance,
        digitStyle: state.digitStyle,
      }),
      onRehydrateStorage: () => (state) => {
        state?._setHasHydrated(true);
      },
    },
  ),
);
