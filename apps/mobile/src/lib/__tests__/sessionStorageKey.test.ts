import { createClient } from '@supabase/supabase-js';
import { defaultSessionStorageKey } from '../supabase';

jest.mock('../secureSessionStorage', () => ({ secureSessionStorage: {} }));

// The app passes this key explicitly; it must equal the library default, or every user would be signed out.
it('matches the Supabase default session storage key', () => {
  const url = 'https://spbilqgtgtrvhyfdcdma.supabase.co';
  const client = createClient(url, 'public-anon-key', { auth: { persistSession: false } });
  const libraryKey = (client.auth as unknown as { storageKey: string }).storageKey;
  expect(defaultSessionStorageKey(url)).toBe(libraryKey);
  expect(libraryKey).toBe('sb-spbilqgtgtrvhyfdcdma-auth-token');
});
