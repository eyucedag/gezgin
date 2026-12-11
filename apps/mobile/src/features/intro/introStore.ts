import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface IntroState {
  /** The first-launch intro was finished or skipped on this device. */
  seen: boolean;
  /** Saved state has been read; until then the root layout shows a loading view. */
  hydrated: boolean;
  markSeen: () => void;
}

/** Per-device flag (not synced): the intro is shown once, before the welcome screen. */
export const useIntroStore = create<IntroState>()(
  persist(
    (set) => ({
      seen: false,
      hydrated: false,
      markSeen: () => set({ seen: true }),
    }),
    {
      name: 'gezgin.intro.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ seen: s.seen }),
      // A failed read must not block the app: continue as if the intro was never seen.
      onRehydrateStorage: () => () => useIntroStore.setState({ hydrated: true }),
    },
  ),
);
