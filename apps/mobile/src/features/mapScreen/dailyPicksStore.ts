import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface StoredPick {
  id: string;
  lng: number;
  lat: number;
  category: string;
  subcategory: string;
}

interface DailyPicksState {
  userId: string | null;
  day: string | null;
  /** the city (province) the picks were chosen in; null when it was not known (picked around the user instead) */
  province: string | null;
  picks: StoredPick[];
  save: (userId: string, day: string, province: string | null, picks: StoredPick[]) => void;
}

/**
 * Today's picks, kept on the phone so they stay the same for the whole day even if the user moves
 * (owner request 2026-12-21). A new day or another account replaces them.
 */
export const useDailyPicksStore = create<DailyPicksState>()(
  persist(
    (set) => ({
      userId: null,
      day: null,
      province: null,
      picks: [],
      save: (userId, day, province, picks) => set({ userId, day, province, picks }),
    }),
    {
      name: 'gezgin.dailyPicks.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ userId: s.userId, day: s.day, province: s.province, picks: s.picks }),
    },
  ),
);
