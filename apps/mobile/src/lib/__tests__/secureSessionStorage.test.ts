/**
 * Uses an in-memory SecureStore and a reversible fake AES so the storage logic
 * (key handling, tamper handling, cleanup) can be tested off-device.
 * The real AES-GCM implementation is native and must be verified on a device.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureSessionStorage } from '../secureSessionStorage';

const mockSecure = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'afterFirstUnlockThisDeviceOnly',
  getItemAsync: jest.fn(async (k: string) => mockSecure.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => void mockSecure.set(k, v)),
  deleteItemAsync: jest.fn(async (k: string) => void mockSecure.delete(k)),
}));

jest.mock('expo-crypto', () => {
  const toB64 = (b: Uint8Array) => Buffer.from(b).toString('base64');
  const fromB64 = (s: string) => new Uint8Array(Buffer.from(s, 'base64'));
  class AESEncryptionKey {
    raw: number;
    constructor(value: number) {
      this.raw = value;
    }
    static async generate() {
      return new AESEncryptionKey(Math.floor(Math.random() * 200) + 1);
    }
    static async import(s: string) {
      return new AESEncryptionKey(Number(Buffer.from(s, 'base64').toString()));
    }
    async encoded() {
      return Buffer.from(String(this.raw)).toString('base64');
    }
  }
  class AESSealedData {
    bytes: Uint8Array;
    constructor(value: Uint8Array) {
      this.bytes = value;
    }
    static fromCombined(s: string) {
      const bytes = fromB64(s);
      if (bytes[0] !== 0x47) throw new Error('bad tag');
      return new AESSealedData(bytes);
    }
    async combined() {
      return toB64(this.bytes);
    }
  }
  return {
    AESEncryptionKey,
    AESSealedData,
    aesEncryptAsync: async (plain: Uint8Array, key: AESEncryptionKey) =>
      new AESSealedData(Uint8Array.from([0x47, ...plain.map((b) => b ^ key.raw)])),
    aesDecryptAsync: async (sealed: AESSealedData, key: AESEncryptionKey) => sealed.bytes.slice(1).map((b) => b ^ key.raw),
  };
});


const KEY = 'sb-project-auth-token';

beforeEach(async () => {
  mockSecure.clear();
  await AsyncStorage.clear();
});

describe('secureSessionStorage', () => {
  it('round-trips a session with non-ASCII content', async () => {
    const value = JSON.stringify({ access_token: 'x'.repeat(3000), user: { name: 'Çağla Işık' } });
    await secureSessionStorage.setItem(KEY, value);
    expect(await secureSessionStorage.getItem(KEY)).toBe(value);
  });

  it('never stores the plaintext session in AsyncStorage', async () => {
    await secureSessionStorage.setItem(KEY, '{"refresh_token":"super-secret"}');
    const raw = await AsyncStorage.getItem(`enc:${KEY}`);
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('super-secret');
    expect(Buffer.from(raw ?? '', 'base64').toString('latin1')).not.toContain('super-secret');
  });

  it('returns null when nothing is stored', async () => {
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('discards tampered data and its key', async () => {
    await secureSessionStorage.setItem(KEY, 'session');
    await AsyncStorage.setItem(`enc:${KEY}`, Buffer.from('garbage').toString('base64'));
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
    expect(await AsyncStorage.getItem(`enc:${KEY}`)).toBeNull();
    expect(mockSecure.size).toBe(0);
  });

  it('treats data without a key as invalid (e.g. keychain wiped)', async () => {
    await secureSessionStorage.setItem(KEY, 'session');
    mockSecure.clear();
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('removes both data and key', async () => {
    await secureSessionStorage.setItem(KEY, 'session');
    await secureSessionStorage.removeItem(KEY);
    expect(await AsyncStorage.getItem(`enc:${KEY}`)).toBeNull();
    expect(mockSecure.size).toBe(0);
  });
});
