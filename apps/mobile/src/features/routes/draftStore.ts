import type { RouteStopType } from '@gezgin/shared';
import { create } from 'zustand';
import type { DraftStop, RouteDraft, RouteRow } from './api';

let seq = 0;
const key = () => `s${Date.now().toString(36)}${(seq++).toString(36)}`;

export const emptyDraft = (): RouteDraft => ({ id: null, title: '', mode: 'walking', startsOn: null, endsOn: null, notes: '', stops: [] });

export const draftFromRoute = (r: RouteRow): RouteDraft => ({
  id: r.id,
  title: r.title,
  mode: r.mode,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  notes: r.notes,
  stops: r.route_stops.map((s) => ({ key: key(), name: s.name, stopType: s.stop_type, placeId: s.place_id, lng: s.lng, lat: s.lat, note: s.note })),
  baseVersion: r.stops_version ?? null,
});

/** Comparable form of a draft (stop keys are local and ignored). */
export const draftSignature = ({ baseVersion: _v, ...d }: RouteDraft): string => JSON.stringify({ ...d, stops: d.stops.map(({ key: _k, ...rest }) => rest) });

interface DraftState {
  draft: RouteDraft;
  /** Signature of the saved version (an empty draft for a new route), to tell whether there are unsaved changes. */
  baseline: string;
  /** true while the map is picking a point for this draft */
  picking: boolean;
  start: (d: RouteDraft) => void;
  patch: (p: Partial<Omit<RouteDraft, 'stops'>>) => void;
  addStop: (s: Omit<DraftStop, 'key'>) => void;
  updateStop: (key: string, p: Partial<Omit<DraftStop, 'key'>>) => void;
  removeStop: (key: string) => void;
  moveStop: (key: string, delta: -1 | 1) => void;
  setPicking: (v: boolean) => void;
}

/** The route being edited. Lives outside the screen so the map can add a picked point and the editor keeps it. */
export const useRouteDraft = create<DraftState>()((set) => ({
  draft: emptyDraft(),
  baseline: draftSignature(emptyDraft()),
  picking: false,
  // A new route counts as changed as soon as it has any content (e.g. a place it was started with).
  start: (draft) => set({ draft, picking: false, baseline: draftSignature(draft.id ? draft : emptyDraft()) }),
  patch: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
  addStop: (stop) => set((s) => ({ draft: { ...s.draft, stops: [...s.draft.stops, { ...stop, key: key() }].slice(0, 100) } })),
  updateStop: (k, p) => set((s) => ({ draft: { ...s.draft, stops: s.draft.stops.map((x) => (x.key === k ? { ...x, ...p } : x)) } })),
  removeStop: (k) => set((s) => ({ draft: { ...s.draft, stops: s.draft.stops.filter((x) => x.key !== k) } })),
  moveStop: (k, delta) =>
    set((s) => {
      const i = s.draft.stops.findIndex((x) => x.key === k);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= s.draft.stops.length) return s;
      const stops = [...s.draft.stops];
      const [item] = stops.splice(i, 1);
      if (item) stops.splice(j, 0, item);
      return { draft: { ...s.draft, stops } };
    }),
  setPicking: (picking) => set({ picking }),
}));

export const DEFAULT_STOP_TYPE: RouteStopType = 'waypoint';
