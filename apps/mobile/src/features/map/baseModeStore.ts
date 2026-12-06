import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const BASE_MODES = ['standard', 'satellite', 'topo'] as const;
export type BaseMode = (typeof BASE_MODES)[number];

/** Map look chosen on this device (not synced). */
export const useBaseMode = create<{ mode: BaseMode; setMode: (m: BaseMode) => void }>()(
  persist((set) => ({ mode: 'standard', setMode: (mode) => set({ mode }) }), {
    name: 'gezgin.map.baseMode',
    storage: createJSONStorage(() => AsyncStorage),
    merge: (saved, current) => {
      const m = (saved as { mode?: unknown } | undefined)?.mode;
      return { ...current, mode: BASE_MODES.includes(m as BaseMode) ? (m as BaseMode) : 'standard' };
    },
  }),
);
