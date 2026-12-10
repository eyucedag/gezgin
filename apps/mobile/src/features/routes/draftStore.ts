import { create } from 'zustand';
import type { DraftStop, RouteDraft, RouteRow } from './api';

let seq = 0;
const key = () => `s${Date.now().toString(36)}${(seq++).toString(36)}`;

export const emptyDraft = (): RouteDraft => ({ id: null, title: '', modes: ['walking'], startsOn: null, endsOn: null, notes: '', stops: [] });

export const draftFromRoute = (r: RouteRow): RouteDraft => ({
  id: r.id,
  title: r.title,
  modes: r.modes.length > 0 ? [...r.modes] : [r.mode],
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  notes: r.notes,
  stops: r.route_stops.map((s) => ({ key: key(), name: s.name, stopType: s.stop_type, placeId: s.place_id, lng: s.lng, lat: s.lat, note: s.note, startsOn: s.starts_on ?? null, endsOn: s.ends_on ?? null })),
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
  /** where a picked point goes: the start, the end, or a stop between them */
  pickTarget: PickTarget;
  /** true once an end point is chosen: it is then the last point. Before that, points after the start are stops. */
  hasEnd: boolean;
  start: (d: RouteDraft) => void;
  patch: (p: Partial<Omit<RouteDraft, 'stops'>>) => void;
  addStop: (s: Omit<DraftStop, 'key'>) => void;
  updateStop: (key: string, p: Partial<Omit<DraftStop, 'key'>>) => void;
  removeStop: (key: string) => void;
  moveStop: (key: string, delta: -1 | 1) => void;
  setPicking: (v: boolean, target?: PickTarget) => void;
  /** Adds a picked point at the place `pickTarget` names. */
  addPicked: (s: Omit<DraftStop, 'key'>) => void;
}

export type PickTarget = 'start' | 'end' | 'stop';

/** Pure: where a new point goes. Start first; end last; a stop just before the end (or last when there is no end yet). */
export function insertStop<T>(stops: readonly T[], item: T, target: PickTarget, hasEnd: boolean): T[] {
  if (target === 'start') return [item, ...stops];
  if (target === 'stop' && hasEnd && stops.length >= 2) return [...stops.slice(0, -1), item, ...stops.slice(-1)];
  return [...stops, item];
}

/** Pure: whether a point may move by `delta` (the end stays last; nothing moves past it). */
export function canMove(i: number, delta: -1 | 1, count: number, hasEnd: boolean): boolean {
  const j = i + delta;
  if (i < 0 || j < 0 || j >= count) return false;
  return !(hasEnd && (i === count - 1 || j === count - 1));
}

/** The route being edited. Lives outside the screen so the map can add a picked point and the editor keeps it. */
export const useRouteDraft = create<DraftState>()((set) => ({
  draft: emptyDraft(),
  baseline: draftSignature(emptyDraft()),
  picking: false,
  pickTarget: 'stop',
  hasEnd: false,
  // A new route counts as changed as soon as it has any content (e.g. a place it was started with).
  // A saved route's last point is its end.
  start: (draft) => set({ draft, picking: false, hasEnd: draft.stops.length >= 2, baseline: draftSignature(draft.id ? draft : emptyDraft()) }),
  patch: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
  addStop: (stop) => set((s) => ({ draft: { ...s.draft, stops: [...s.draft.stops, { ...stop, key: key() }].slice(0, 100) } })),
  updateStop: (k, p) => set((s) => ({ draft: { ...s.draft, stops: s.draft.stops.map((x) => (x.key === k ? { ...x, ...p } : x)) } })),
  removeStop: (k) =>
    set((s) => {
      const last = s.draft.stops[s.draft.stops.length - 1];
      const stops = s.draft.stops.filter((x) => x.key !== k);
      // Removing the end (or everything but one point) leaves no end.
      const hasEnd = s.hasEnd && last?.key !== k && stops.length >= 2;
      return { draft: { ...s.draft, stops }, hasEnd };
    }),
  moveStop: (k, delta) =>
    set((s) => {
      const i = s.draft.stops.findIndex((x) => x.key === k);
      const j = i + delta;
      if (!canMove(i, delta, s.draft.stops.length, s.hasEnd)) return s;
      const stops = [...s.draft.stops];
      const [item] = stops.splice(i, 1);
      if (item) stops.splice(j, 0, item);
      return { draft: { ...s.draft, stops } };
    }),
  setPicking: (picking, target) => set(target ? { picking, pickTarget: target } : { picking }),
  addPicked: (stop) =>
    set((s) => ({
      draft: { ...s.draft, stops: insertStop(s.draft.stops, { ...stop, key: key() }, s.pickTarget, s.hasEnd).slice(0, 100) },
      hasEnd: s.hasEnd || (s.pickTarget === 'end' && s.draft.stops.length >= 1),
    })),
}));

/** The first point is the start and the last (with at least two) the end; the rest are stops between them. */
export type StopRole = 'start' | 'end' | 'middle';
export const stopRole = (i: number, count: number, hasEnd = true): StopRole =>
  i === 0 ? 'start' : hasEnd && i === count - 1 ? 'end' : 'middle';

/**
 * Start and end are not stops: they have no stop type of their own and take their date from the route
 * (start → the route's start date, end → its end date).
 */
export function withEndpointDefaults<T extends { stopType: DraftStop['stopType']; startsOn?: string | null; endsOn?: string | null }>(
  stops: readonly T[],
  startsOn: string | null,
  endsOn: string | null,
  hasEnd = true,
): T[] {
  return stops.map((s, i) => {
    const role = stopRole(i, stops.length, hasEnd);
    if (role === 'middle') return s;
    return { ...s, stopType: 'waypoint', startsOn: role === 'start' ? startsOn : endsOn, endsOn: null };
  });
}

/** Adds a point chosen from search to the draft at the place being picked and ends picking. */
export function addSearchedPoint(p: { name: string; placeId: string | null; lng: number; lat: number }) {
  const st = useRouteDraft.getState();
  st.addPicked({ name: p.name.slice(0, 120), stopType: 'waypoint', placeId: p.placeId, lng: p.lng, lat: p.lat, note: '' });
  st.setPicking(false);
}

