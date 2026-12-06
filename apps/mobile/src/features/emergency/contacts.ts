import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

/** Personal emergency contacts. Owner decision (2026-12-06): stored only on this phone (encrypted keychain), never sent to the server. */
export const EMERGENCY_CONTACTS_MAX = 5;

export const emergencyContactSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1, 'validation.emergencyContact.nameRequired').max(60),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{3,24}$/, 'validation.emergencyContact.phoneInvalid')
    .refine((p) => p.replace(/\D/g, '').length >= 3, 'validation.emergencyContact.phoneInvalid'),
  relation: z.string().trim().max(40).default(''),
});
export type EmergencyContact = z.infer<typeof emergencyContactSchema>;

/** Number as dialled: digits and a leading "+". */
export const dialable = (phone: string) => (phone.trim().startsWith('+') ? '+' : '') + phone.replace(/\D/g, '');

/** SMS link with a prefilled message (iOS separates the body with "&", Android with "?"). */
export function smsUrl(phone: string, body: string, os: 'ios' | 'android' | string): string {
  return `sms:${dialable(phone)}${os === 'ios' ? '&' : '?'}body=${encodeURIComponent(body)}`;
}

/** Plain map link for the message (text only; opens in the recipient's maps app or browser). */
export const mapsLink = (lat: number, lng: number) => `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`;

const KEY = 'gezgin.emergencyContacts';
const secureStorage: StateStorage = {
  getItem: (name) => SecureStore.getItemAsync(name.replace(/[^A-Za-z0-9._-]/g, '_')),
  setItem: (name, value) => SecureStore.setItemAsync(name.replace(/[^A-Za-z0-9._-]/g, '_'), value, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY }),
  removeItem: (name) => SecureStore.deleteItemAsync(name.replace(/[^A-Za-z0-9._-]/g, '_')),
};

interface ContactsState {
  contacts: EmergencyContact[];
  /** Adds or replaces (same id). Returns false when the list is full. */
  save: (c: EmergencyContact) => boolean;
  remove: (id: string) => void;
}

export const useEmergencyContacts = create<ContactsState>()(
  persist(
    (set, get) => ({
      contacts: [],
      save: (c) => {
        const list = get().contacts;
        const exists = list.some((x) => x.id === c.id);
        if (!exists && list.length >= EMERGENCY_CONTACTS_MAX) return false;
        set({ contacts: exists ? list.map((x) => (x.id === c.id ? c : x)) : [...list, c] });
        return true;
      },
      remove: (id) => set({ contacts: get().contacts.filter((x) => x.id !== id) }),
    }),
    {
      name: KEY,
      storage: createJSONStorage(() => secureStorage),
      partialize: (s) => ({ contacts: s.contacts }),
      // Stored data is validated; anything malformed is dropped.
      merge: (saved, current) => {
        const raw = (saved as { contacts?: unknown } | undefined)?.contacts;
        const parsed = z.array(emergencyContactSchema).max(EMERGENCY_CONTACTS_MAX).safeParse(raw);
        return { ...current, contacts: parsed.success ? parsed.data : [] };
      },
    },
  ),
);
