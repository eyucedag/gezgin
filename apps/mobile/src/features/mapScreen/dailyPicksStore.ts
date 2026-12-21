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
  /** the area the picks were chosen in ("Province/District", or just "Province"); null when picked around the user */
  area: string | null;
  picks: StoredPick[];
  save: (userId: string, day: string, area: string | null, picks: StoredPick[]) => void;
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
      area: null,
      picks: [],
      save: (userId, day, area, picks) => set({ userId, day, area, picks }),
    }),
    {
      name: 'gezgin.dailyPicks.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ userId: s.userId, day: s.day, area: s.area, picks: s.picks }),
    },
  ),
);
