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

export interface TrackTotals {
  distanceM: number;
  movingS: number;
}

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
