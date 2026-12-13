import { distanceMeters } from '../places/geo';

export interface TrackPoint {
  seq: number;
  /** ms since epoch */
  t: number;
  lng: number;
  lat: number;
  acc: number | null;
}

export const TRACK_RULES = {
  /** fixes worse than this are dropped */
  maxAccuracyM: 50,
  /** points closer than this to the last kept point are not stored (GPS jitter while standing) */
  minStepM: 5,
  /** faster than this between two fixes is a GPS jump, not movement (≈ 250 km/h) */
  maxSpeedMs: 70,
  /** a gap longer than this (app in background, tunnel) does not count as moving time */
  maxGapS: 120,
  /** slower than this is standing still */
  minMovingSpeedMs: 0.3,
  /** a route stop counts as passed within this distance */
  stopRadiusM: 100,
} as const;

/**
 * Decides whether a new GPS fix is kept, and how much distance / moving time it adds.
 * Pure, so it is unit-tested; the tracker calls it for every fix.
 */
export function acceptFix(last: TrackPoint | null, fix: Omit<TrackPoint, 'seq'>): { keep: boolean; addDistanceM: number; addMovingS: number } {
  if (fix.acc !== null && fix.acc > TRACK_RULES.maxAccuracyM) return { keep: false, addDistanceM: 0, addMovingS: 0 };
  if (!last) return { keep: true, addDistanceM: 0, addMovingS: 0 };
  const d = distanceMeters(last, fix);
  const dt = (fix.t - last.t) / 1000;
  if (dt <= 0) return { keep: false, addDistanceM: 0, addMovingS: 0 };
  if (d < TRACK_RULES.minStepM) return { keep: false, addDistanceM: 0, addMovingS: 0 };
  const speed = d / dt;
  if (speed > TRACK_RULES.maxSpeedMs) return { keep: false, addDistanceM: 0, addMovingS: 0 };
  const moving = dt <= TRACK_RULES.maxGapS && speed >= TRACK_RULES.minMovingSpeedMs;
  return { keep: true, addDistanceM: d, addMovingS: moving ? dt : 0 };
}

/** GPS altitude is noisy (tens of metres on phones without a barometer): only moves of at least this much count. */
export const ELEVATION_RULES = { minStepM: 15, maxAccuracyM: 30 } as const;

/**
 * Running elevation gain / loss with hysteresis: a new reference height is taken only after the altitude moved
 * at least `minStepM` from the last one, so jitter does not add up. Fixes without altitude or a poor vertical
 * accuracy are ignored. Pure; the store calls it for every kept fix.
 */
export function elevationStep(
  state: { ref: number | null; up: number; down: number },
  alt: number | null,
  accuracy: number | null,
): { ref: number | null; up: number; down: number } {
  if (alt === null || !Number.isFinite(alt)) return state;
  if (accuracy !== null && accuracy > ELEVATION_RULES.maxAccuracyM) return state;
  if (state.ref === null) return { ...state, ref: alt };
  const diff = alt - state.ref;
  if (Math.abs(diff) < ELEVATION_RULES.minStepM) return state;
  return diff > 0 ? { ref: alt, up: state.up + diff, down: state.down } : { ref: alt, up: state.up, down: state.down - diff };
}

/** Indexes of route stops the track has come within the stop radius of. */
export function passedStops(track: { lng: number; lat: number }[], stops: { lng: number; lat: number }[]): number[] {
  const out: number[] = [];
  stops.forEach((s, i) => {
    if (track.some((p) => distanceMeters(p, s) <= TRACK_RULES.stopRadiusM)) out.push(i);
  });
  return out;
}

/** "1 sa 05 dk" style duration. */
export function formatDuration(totalS: number, labels: { h: string; m: string }): string {
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  return h > 0 ? `${h} ${labels.h} ${String(m).padStart(2, '0')} ${labels.m}` : `${m} ${labels.m}`;
}

/**
 * Turns a track into SVG polyline points that fit a w × h box (padding `pad`), keeping the real shape
 * (longitude is scaled by cos(latitude)). Long tracks are thinned to at most `maxPoints`.
 * Used by the summary card, which draws the line without a map so the place stays unidentifiable.
 */
export function projectTrack(
  pts: { lng: number; lat: number }[],
  w: number,
  h: number,
  pad: number,
  maxPoints = 300,
): string | null {
  if (pts.length < 2) return null;
  const step = Math.max(1, Math.ceil(pts.length / maxPoints));
  const thin = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
  const midLat = thin.reduce((s, p) => s + p.lat, 0) / thin.length;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const xs = thin.map((p) => p.lng * kx);
  const ys = thin.map((p) => -p.lat);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  if (spanX === 0 && spanY === 0) return null;
  const scale = Math.min((w - 2 * pad) / (spanX || 1e-9), (h - 2 * pad) / (spanY || 1e-9));
  const offX = (w - spanX * scale) / 2;
  const offY = (h - spanY * scale) / 2;
  return thin.map((_, i) => `${((xs[i] ?? 0) - minX) * scale + offX},${((ys[i] ?? 0) - minY) * scale + offY}`.replace(/(\d+\.\d{1})\d+/g, '$1')).join(' ');
}

/** Average moving speed in km/h, or null when nothing was moving. */
export function averageSpeedKmh(distanceM: number, movingS: number): number | null {
  return movingS > 0 && distanceM > 0 ? (distanceM / movingS) * 3.6 : null;
}
