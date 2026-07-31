import * as Crypto from 'expo-crypto';

import { preferencesStorage } from '@/lib/storage';

const DEVICE_ID_KEY = 'saudi-match/device-id';

/** Stable per-install identifier (not a hardware id) used to target push notifications for both guest and signed-in users — see devices table in DATABASE.md. */
export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await preferencesStorage.getItem(DEVICE_ID_KEY);
  if (existing) return existing;

  const generated = Crypto.randomUUID();
  await preferencesStorage.setItem(DEVICE_ID_KEY, generated);
  return generated;
}
