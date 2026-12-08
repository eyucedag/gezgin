import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

/** Readings less sure than this (metres, vertical) are ignored, so one bad GPS fix does not set the day's peak. */
export const PEAK_MAX_ACCURACY_M = 30;
const STORAGE_KEY = 'gezgin.dailyPeak.v1';

export interface DailyPeak {
  /** Local day, "YYYY-MM-DD". */
  day: string;
  altitude: number;
  at: number;
  lng: number;
  lat: number;
}

export const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The new peak after a reading (pure). A peak from another day is replaced. */
export function nextPeak(
  cur: DailyPeak | null,
  r: { altitude: number | null; accuracy: number | null; at: number; lng: number; lat: number },
): DailyPeak | null {
  const day = localDay(new Date(r.at));
  const today = cur && cur.day === day ? cur : null;
  if (r.altitude == null || !Number.isFinite(r.altitude) || r.accuracy == null || r.accuracy > PEAK_MAX_ACCURACY_M) return today;
  if (today && today.altitude >= r.altitude) return today;
  return { day, altitude: r.altitude, at: r.at, lng: r.lng, lat: r.lat };
}

interface PeakState {
  peak: DailyPeak | null;
  loaded: boolean;
  load: () => Promise<void>;
  record: (r: { altitude: number | null; accuracy: number | null; at: number; lng: number; lat: number }) => void;
}

/**
 * Highest point reached today, from GPS altitude measured while the app is open (altitude screen and journeys).
 * Kept only on this phone.
 */
export const useDailyPeak = create<PeakState>()((set, get) => ({
  peak: null,
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const p = raw ? (JSON.parse(raw) as DailyPeak) : null;
      set({ peak: p && typeof p.altitude === 'number' && typeof p.day === 'string' ? p : null, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
  record: (r) => {
    // The stored peak is read first, so a reading right after start-up cannot overwrite a higher one.
    if (!get().loaded) {
      void get()
        .load()
        .then(() => get().record(r));
      return;
    }
    const cur = get().peak;
    const next = nextPeak(cur, r);
    if (next === cur) return;
    set({ peak: next });
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
  },
}));
