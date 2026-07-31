import { Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold } from '@expo-google-fonts/cairo';
import { Inter_600SemiBold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';

/** Loads the brand typefaces (Cairo for Arabic UI text, Inter for scores/numerals). Returns false until ready — callers should keep the splash screen up until then. */
export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Inter_600SemiBold,
  });
  return loaded;
}
