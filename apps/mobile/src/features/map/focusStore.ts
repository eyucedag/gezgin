import { create } from 'zustand';

/** A request from another screen (search, saved list) to move the map and optionally open a place. */
export interface MapFocus {
  center: [number, number];
  zoom: number;
  placeId?: string;
}

interface MapFocusState {
  pending: MapFocus | null;
  focus: (f: MapFocus) => void;
  take: () => MapFocus | null;
}

export const useMapFocus = create<MapFocusState>()((set, get) => ({
  pending: null,
  focus: (pending) => set({ pending }),
  take: () => {
    const p = get().pending;
    if (p) set({ pending: null });
    return p;
  },
}));

export const PLACE_FOCUS_ZOOM = 15;

/** Last map centre, so other screens (weather) can offer "the area shown on the map". */
export const useMapCenter = create<{ center: [number, number] | null; setCenter: (c: [number, number]) => void }>()((set) => ({
  center: null,
  setCenter: (center) => set({ center }),
}));
