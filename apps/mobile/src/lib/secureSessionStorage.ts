import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { utf8Decode, utf8Encode } from './utf8';

/**
 * Session storage for Supabase Auth.
 *
 * SecureStore (Keychain / Keystore) has a small value size limit, while a Supabase session
 * can exceed it. So: a random 256-bit AES key lives in SecureStore, and the session itself is
 * stored AES-GCM encrypted in AsyncStorage. Tampered or undecryptable data is discarded.
 */
const keyName = (storageKey: string) => `${storageKey.replace(/[^A-Za-z0-9._-]/g, '_')}.k`;
const dataName = (storageKey: string) => `enc:${storageKey}`;

async function loadKey(storageKey: string, create: boolean): Promise<AESEncryptionKey | null> {
  const stored = await SecureStore.getItemAsync(keyName(storageKey));
  if (stored) return AESEncryptionKey.import(stored, 'base64');
  if (!create) return null;
  const key = await AESEncryptionKey.generate(256);
  await SecureStore.setItemAsync(keyName(storageKey), await key.encoded('base64'), {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  return key;
}

export const secureSessionStorage = {
  async getItem(storageKey: string): Promise<string | null> {
    const combined = await AsyncStorage.getItem(dataName(storageKey));
    if (!combined) return null;
    try {
      const key = await loadKey(storageKey, false);
      if (!key) throw new Error('missing key');
      const plain = await aesDecryptAsync(AESSealedData.fromCombined(combined), key, { output: 'bytes' });
      return utf8Decode(plain);
    } catch {
      await secureSessionStorage.removeItem(storageKey);
      return null;
    }
  },
  async setItem(storageKey: string, value: string): Promise<void> {
    const key = await loadKey(storageKey, true);
    if (!key) throw new Error('could not create encryption key');
    const sealed = await aesEncryptAsync(utf8Encode(value), key);
    await AsyncStorage.setItem(dataName(storageKey), await sealed.combined('base64'));
  },
  async removeItem(storageKey: string): Promise<void> {
    await AsyncStorage.removeItem(dataName(storageKey));
    await SecureStore.deleteItemAsync(keyName(storageKey));
  },
};
