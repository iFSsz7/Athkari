import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/**
 * Non-sensitive local preferences (language, theme, guest favorites, notification toggles).
 * Matches the `StateStorage` shape zustand's `persist` middleware expects.
 */
export const preferencesStorage = {
  getItem: (name: string) => AsyncStorage.getItem(name),
  setItem: (name: string, value: string) => AsyncStorage.setItem(name, value),
  removeItem: (name: string) => AsyncStorage.removeItem(name),
};

/**
 * Sensitive device-side values (auth session tokens). Backs the Supabase client's storage
 * adapter — see src/lib/supabase.ts. Never used for plain preferences.
 */
export const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};
