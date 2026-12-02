import type { MapRoute } from '../map/bridge';
import { distanceMeters } from '../places/geo';

export interface LngLat {
  lng: number;
  lat: number;
}

/** Straight-line legs between consecutive stops (owner decision: no routing service). */
export function legDistances(stops: LngLat[]): number[] {
  return stops.slice(1).map((s, i) => distanceMeters(stops[i] as LngLat, s));
}

export const totalDistance = (stops: LngLat[]) => legDistances(stops).reduce((a, b) => a + b, 0);

/** [west, south, east, north] around the points, or null when there are none. */
export function boundsOf(points: LngLat[]): [number, number, number, number] | null {
  if (points.length === 0) return null;
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  const pad = points.length === 1 ? 0.01 : 0;
  return [Math.min(...lngs) - pad, Math.min(...lats) - pad, Math.max(...lngs) + pad, Math.max(...lats) + pad];
}

/** Map drawing: numbered stops, green start, red end. */
export function toMapRoute(stops: LngLat[], track?: [number, number][]): MapRoute {
  return {
    stops: stops.map((s, i) => ({ lng: s.lng, lat: s.lat, label: String(i + 1), kind: i === 0 ? 'start' : i === stops.length - 1 ? 'end' : 'stop' })),
    ...(track ? { track } : {}),
  };
}
