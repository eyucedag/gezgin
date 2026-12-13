import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { queryClient } from '../../lib/queryClient';
import { requireSupabase } from '../../lib/supabase';
import { acceptFix, elevationStep, passedStops, type TrackPoint } from './track';

const STORAGE_KEY = 'gezgin.journeys.v1';
const BATCH = 200;

export type JourneyStatus = 'active' | 'paused' | 'finished';

/** A journey as kept on the device until everything has reached the server. */
export interface LocalJourney {
  id: string;
  routeId: string | null;
  routeTitle: string | null;
  stops: { lng: number; lat: number }[];
  keepTrack: boolean;
  status: JourneyStatus;
  startedAt: number;
  finishedAt: number | null;
  points: TrackPoint[];
  nextSeq: number;
  distanceM: number;
  movingS: number;
  /** elevation gain / loss (m) and the reference height of the filter; missing in journeys saved by older versions */
  ascentM?: number;
  descentM?: number;
  altRef?: number | null;
  passed: number[];
  /** outbox state */
  serverStarted: boolean;
  sentSeq: number;
  totalsDirty: boolean;
  /** after a pause the next fix starts a new segment (no distance across the pause) */
  breakNext?: boolean;
  /** latest raw GPS fix (also when it is too inaccurate to keep): drives the "you are here" dot */
  lastFix?: { lng: number; lat: number; acc: number | null; t: number };
  /** the user chose "don't save": delete it on the server once online */
  discarded?: boolean;
}

interface JourneyState {
  loaded: boolean;
  active: LocalJourney | null;
  /** finished journeys still waiting to be uploaded */
  pending: LocalJourney[];
  syncing: boolean;
  lastSyncError: string | null;
  load: () => Promise<void>;
  start: (opts: { routeId: string | null; routeTitle: string | null; stops: { lng: number; lat: number }[]; keepTrack: boolean }) => void;
  /** Adds a stop to the running journey (e.g. a saved place). */
  addStop: (stop: { lng: number; lat: number }) => void;
  addFix: (fix: Omit<TrackPoint, 'seq'>, altitude?: { alt: number | null; acc: number | null }) => void;
  setStatus: (s: 'active' | 'paused') => void;
  finish: () => void;
  /** Stop without saving: nothing stays on the device; anything already uploaded is deleted. */
  discard: () => void;
  sync: () => Promise<void>;
  /** Route journey ended on the server (the route owner finished it): finish it here too. Returns the route title if so. */
  checkEnded: () => Promise<string | null>;
  /** Finishes my journeys still open on the server that this device does not have (a lost local copy). */
  finishStale: () => Promise<void>;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist(state: Pick<JourneyState, 'active' | 'pending'>, immediate = false) {
  const write = () => void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ active: state.active, pending: state.pending })).catch(() => undefined);
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  if (immediate) write();
  else saveTimer = setTimeout(write, 3000);
}

/** Uploads one journey's outbox in order: start → unsent points → totals. Returns true when nothing is left. */
async function flushJourney(j: LocalJourney): Promise<LocalJourney> {
  const sb = requireSupabase();
  let cur = j;
  if (cur.discarded) {
    const { error } = await sb.rpc('delete_journey', { p_id: cur.id, p_track_only: false });
    if (error && error.code !== 'P0002') throw error;
    return { ...cur, serverStarted: false };
  }
  if (!cur.serverStarted) {
    const { error } = await sb.rpc('start_journey', {
      p_id: cur.id,
      p_route: cur.routeId ?? (null as unknown as string),
      p_keep_track: cur.keepTrack,
      p_started_at: new Date(cur.startedAt).toISOString(),
    });
    if (error) throw error;
    cur = { ...cur, serverStarted: true };
  }
  if (cur.keepTrack) {
    let unsent = cur.points.filter((p) => p.seq > cur.sentSeq);
    while (unsent.length > 0) {
      const batch = unsent.slice(0, BATCH);
      const { error } = await sb.rpc('append_journey_points', {
        p_id: cur.id,
        p_points: batch.map((p) => ({ seq: p.seq, t: new Date(p.t).toISOString(), lng: p.lng, lat: p.lat, acc: p.acc })),
      });
      if (error) throw error;
      cur = { ...cur, sentSeq: batch[batch.length - 1]?.seq ?? cur.sentSeq };
      unsent = unsent.slice(BATCH);
    }
  }
  if (cur.totalsDirty) {
    const { error } = await sb.rpc('update_journey', {
      p_id: cur.id,
      p_status: cur.status,
      p_distance_m: Math.round(cur.distanceM),
      p_moving_s: Math.round(cur.movingS),
      p_stops_passed: cur.passed.length,
      p_finished_at: cur.finishedAt ? new Date(cur.finishedAt).toISOString() : undefined,
    });
    if (error) throw error;
    if ((cur.ascentM ?? 0) > 0 || (cur.descentM ?? 0) > 0) {
      const { error: elevError } = await sb.rpc('set_journey_elevation', { p_id: cur.id, p_ascent_m: Math.round(cur.ascentM ?? 0), p_descent_m: Math.round(cur.descentM ?? 0) });
      if (elevError) throw elevError;
    }
    cur = { ...cur, totalsDirty: false };
  }
  return cur;
}

/** Nothing left to upload (a discarded journey: its server copy is gone). */
const isDone = (j: LocalJourney): boolean => {
  if (j.discarded) return !j.serverStarted;
  return j.serverStarted && !j.totalsDirty && (!j.keepTrack || j.points.every((p) => p.seq <= j.sentSeq));
};

export const useJourneys = create<JourneyState>()((set, get) => ({
  loaded: false,
  active: null,
  pending: [],
  syncing: false,
  lastSyncError: null,

  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as { active: LocalJourney | null; pending: LocalJourney[] }) : null;
      set({ loaded: true, active: parsed?.active ?? null, pending: parsed?.pending ?? [] });
    } catch {
      set({ loaded: true });
    }
  },

  start: ({ routeId, routeTitle, stops, keepTrack }) => {
    const j: LocalJourney = {
      id: randomUUID(),
      routeId,
      routeTitle,
      stops,
      keepTrack,
      status: 'active',
      startedAt: Date.now(),
      finishedAt: null,
      points: [],
      nextSeq: 0,
      distanceM: 0,
      movingS: 0,
      ascentM: 0,
      descentM: 0,
      altRef: null,
      passed: [],
      serverStarted: false,
      sentSeq: -1,
      totalsDirty: true,
    };
    set({ active: j });
    persist(get(), true);
    void get().sync();
  },

  addStop: (stop) => {
    const j = get().active;
    if (!j || j.status === 'finished') return;
    set({ active: { ...j, stops: [...j.stops, stop] } });
    persist(get(), true);
  },

  addFix: (fix, altitude) => {
    const j0 = get().active;
    if (!j0 || j0.status !== 'active') return;
    const j = { ...j0, lastFix: { lng: fix.lng, lat: fix.lat, acc: fix.acc, t: fix.t } };
    const last = j.breakNext ? null : (j.points[j.points.length - 1] ?? null);
    const r = acceptFix(last, fix);
    if (!r.keep) {
      set({ active: j });
      return;
    }
    const el = altitude ? elevationStep({ ref: j.altRef ?? null, up: j.ascentM ?? 0, down: j.descentM ?? 0 }, altitude.alt, altitude.acc) : null;
    const point: TrackPoint = { ...fix, seq: j.nextSeq };
    const points = [...j.points, point];
    const passed = j.stops.length > 0 ? passedStops([...points.slice(-1)], j.stops).filter((i) => !j.passed.includes(i)) : [];
    set({
      active: {
        ...j,
        points,
        nextSeq: j.nextSeq + 1,
        distanceM: j.distanceM + r.addDistanceM,
        movingS: j.movingS + r.addMovingS,
        ...(el ? { ascentM: el.up, descentM: el.down, altRef: el.ref } : {}),
        passed: passed.length > 0 ? [...j.passed, ...passed].sort((a, b) => a - b) : j.passed,
        totalsDirty: true,
        breakNext: false,
      },
    });
    persist(get());
  },

  setStatus: (status) => {
    const j = get().active;
    if (!j) return;
    // Resuming starts a new segment: whatever happened during the pause is not counted.
    set({ active: { ...j, status, totalsDirty: true, breakNext: status === 'active' ? true : j.breakNext } });
    persist(get(), true);
    void get().sync();
  },

  finish: () => {
    const j = get().active;
    if (!j) return;
    const done: LocalJourney = { ...j, status: 'finished', finishedAt: Date.now(), totalsDirty: true };
    set({ active: null, pending: [...get().pending, done] });
    persist(get(), true);
    void get().sync();
  },

  discard: () => {
    const j = get().active;
    if (!j) return;
    // Always queue a tombstone: an upload of this journey may be in flight right now. Deleting a journey the
    // server never got is harmless (not found counts as done), uploads and deletions run one after another.
    set({ active: null, pending: [...get().pending, { ...j, points: [], discarded: true, serverStarted: true }] });
    persist(get(), true);
    void get().sync();
  },

  checkEnded: async () => {
    const j = get().active;
    if (!j || !j.routeId || !j.serverStarted) return null;
    const { data, error } = await requireSupabase().from('journeys').select('status').eq('id', j.id).maybeSingle();
    if (error || data?.status !== 'finished' || get().active?.id !== j.id) return null;
    // Kept as a finished journey of mine; its final totals are still uploaded.
    get().finish();
    return j.routeTitle ?? '';
  },

  finishStale: async () => {
    const s = get();
    if (!s.loaded) return;
    const keep = [...(s.active ? [s.active.id] : []), ...s.pending.map((j) => j.id)];
    const { data, error } = await requireSupabase().rpc('finish_stale_journeys', { p_keep: keep });
    if (error || !data) return;
    void queryClient.invalidateQueries({ queryKey: ['routes', 'active-ids'] });
    void queryClient.invalidateQueries({ queryKey: ['journeys'] });
  },

  sync: async () => {
    if (get().syncing) return;
    set({ syncing: true });
    try {
      const active = get().active;
      if (active) {
        const next = await flushJourney(active);
        // the active journey may have changed while uploading: keep new points / status, take the sent markers
        const now = get().active;
        if (now && now.id === next.id) {
          set({ active: { ...now, serverStarted: next.serverStarted, sentSeq: next.sentSeq, totalsDirty: now.totalsDirty && (now !== active || next.totalsDirty) } });
        }
      }
      const snapshot = get().pending;
      const left: LocalJourney[] = [];
      let pendingError: string | null = null;
      for (const j of snapshot) {
        // one failing journey must not block the others; the error is reported, the journey stays queued
        const next = await flushJourney(j).catch((e: unknown) => {
          pendingError = e instanceof Error ? e.message : 'sync failed';
          return j;
        });
        if (!isDone(next)) left.push(next);
      }
      // journeys finished while uploading are kept
      const ids = new Set(snapshot.map((j) => j.id));
      set({ pending: [...left, ...get().pending.filter((j) => !ids.has(j.id))], lastSyncError: pendingError });
      // finished journeys reached the server: refresh the lists
      if (snapshot.length > left.length) void queryClient.invalidateQueries({ queryKey: ['journeys'] });
    } catch (e) {
      set({ lastSyncError: e instanceof Error ? e.message : 'sync failed' });
    } finally {
      set({ syncing: false });
      persist(get(), true);
    }
  },
}));
