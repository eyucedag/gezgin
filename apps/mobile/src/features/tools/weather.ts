import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';

/** Forecast as returned by our `weather` Edge Function (MET Norway, CC BY 4.0). Validated: server data is untrusted. */
const n = z.number().nullable();
const symbol = z.string().regex(/^[a-z_]{1,40}$/).nullable();
export const forecastEntrySchema = z.object({
  time: z.string(),
  temp: n,
  wind: n,
  windDir: n,
  humidity: n,
  pressure: n,
  cloud: n,
  symbol1h: symbol,
  precip1h: n,
  symbol6h: symbol,
  precip6h: n,
  /** Metres, from Open-Meteo; missing in older cached payloads. */
  visibility: n.optional(),
});
export const forecastSchema = z.object({
  updatedAt: z.string().nullable(),
  fetchedAt: z.string(),
  stale: z.boolean().optional(),
  series: z.array(forecastEntrySchema).max(200),
});
export type ForecastEntry = z.infer<typeof forecastEntrySchema>;
export type Forecast = z.infer<typeof forecastSchema>;

export interface LatLng {
  lat: number;
  lng: number;
}

/** Live tracking: refreshed every 15 minutes while a weather screen is open (the server caches per MET's rules). */
export function useWeather(at: LatLng | null) {
  return useQuery({
    // ~1 km cell, same as the server cache key
    queryKey: ['weather', at?.lat.toFixed(2), at?.lng.toFixed(2)],
    enabled: at !== null,
    staleTime: 10 * 60_000,
    refetchInterval: 15 * 60_000,
    queryFn: async (): Promise<Forecast> => {
      if (!at) throw new Error('no location');
      const { data, error } = await requireSupabase().functions.invoke('weather', { body: { lat: at.lat, lng: at.lng } });
      if (error) throw error;
      return forecastSchema.parse(data);
    },
  });
}

/** "partlycloudy_night" → "partlycloudy" (labels and icons are keyed by the base code). */
export const symbolBase = (code: string | null) => (code ? code.replace(/_(day|night|polartwilight)$/, '') : null);

/** Entry closest to now (the series starts at the current hour). */
export function currentEntry(series: ForecastEntry[], now: Date): ForecastEntry | null {
  let best: ForecastEntry | null = null;
  let bestDiff = Infinity;
  for (const e of series) {
    const d = Math.abs(new Date(e.time).getTime() - now.getTime());
    if (d < bestDiff) {
      best = e;
      bestDiff = d;
    }
  }
  return best;
}

/** Next `hours` hourly entries starting from the current hour. */
export function nextHours(series: ForecastEntry[], now: Date, hours = 24): ForecastEntry[] {
  const from = now.getTime() - 60 * 60_000;
  return series.filter((e) => new Date(e.time).getTime() >= from && e.symbol1h !== null).slice(0, hours);
}

export interface DaySummary {
  /** local date key YYYY-MM-DD */
  day: string;
  min: number;
  max: number;
  precip: number;
  /** symbol of the entry nearest to 12:00 local time */
  symbol: string | null;
  maxWind: number;
}

const localDayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Daily min / max / precipitation, in the device's time zone. */
export function dailySummaries(series: ForecastEntry[], days = 7): DaySummary[] {
  const map = new Map<string, { temps: number[]; precip: number; winds: number[]; noon: { diff: number; symbol: string | null } }>();
  for (const e of series) {
    const d = new Date(e.time);
    const key = localDayKey(d);
    const day = map.get(key) ?? { temps: [], precip: 0, winds: [], noon: { diff: Infinity, symbol: null } };
    if (e.temp !== null) day.temps.push(e.temp);
    if (e.wind !== null) day.winds.push(e.wind);
    // hourly precipitation where available, otherwise 6-hour totals (the series switches to 6 h steps later on)
    if (e.precip1h !== null && e.symbol1h !== null) day.precip += e.precip1h;
    else if (e.precip6h !== null && e.symbol1h === null) day.precip += e.precip6h;
    const diff = Math.abs(d.getHours() - 12);
    const sym = e.symbol1h ?? e.symbol6h;
    if (sym && diff < day.noon.diff) day.noon = { diff, symbol: sym };
    map.set(key, day);
  }
  return [...map.entries()]
    .filter(([, d]) => d.temps.length > 0)
    .slice(0, days)
    .map(([day, d]) => ({
      day,
      min: Math.min(...d.temps),
      max: Math.max(...d.temps),
      precip: Math.round(d.precip * 10) / 10,
      symbol: d.noon.symbol,
      maxWind: d.winds.length ? Math.max(...d.winds) : 0,
    }));
}

export type WarningKind = 'storm' | 'strongWind' | 'heavyRain' | 'thunder' | 'snowIce' | 'frost' | 'heat';
export interface ForecastWarning {
  kind: WarningKind;
  /** first time the condition is expected */
  at: string;
  /** peak value (m/s, mm or °C) where it makes sense */
  value: number | null;
}

/**
 * Forecast-based warnings for the next `hours` hours. These are derived from the forecast, NOT official warnings;
 * the screen says so. Thresholds: Beaufort 7 / 9 for wind, 10 mm/h or 20 mm/6h rain, ≤ 0 °C, ≥ 35 °C.
 */
export function forecastWarnings(series: ForecastEntry[], now: Date, hours = 24): ForecastWarning[] {
  const until = now.getTime() + hours * 60 * 60_000;
  const window = series.filter((e) => {
    const t = new Date(e.time).getTime();
    return t >= now.getTime() - 60 * 60_000 && t <= until;
  });
  const found = new Map<WarningKind, ForecastWarning>();
  const note = (kind: WarningKind, e: ForecastEntry, value: number | null, better: (a: number, b: number) => boolean = (a, b) => a > b) => {
    const prev = found.get(kind);
    if (!prev) found.set(kind, { kind, at: e.time, value });
    else if (value !== null && prev.value !== null && better(value, prev.value)) found.set(kind, { ...prev, value });
  };
  for (const e of window) {
    const sym = e.symbol1h ?? e.symbol6h ?? '';
    if (e.wind !== null && e.wind >= 20.8) note('storm', e, e.wind);
    else if (e.wind !== null && e.wind >= 13.9) note('strongWind', e, e.wind);
    if ((e.precip1h !== null && e.precip1h >= 10) || (e.precip6h !== null && e.symbol1h === null && e.precip6h >= 20))
      note('heavyRain', e, e.precip1h ?? e.precip6h);
    if (sym.includes('thunder')) note('thunder', e, null);
    if (sym.includes('snow') || sym.includes('sleet')) note('snowIce', e, null);
    if (e.temp !== null && e.temp <= 0) note('frost', e, e.temp, (a, b) => a < b);
    if (e.temp !== null && e.temp >= 35) note('heat', e, e.temp);
  }
  // A storm makes the "strong wind" line redundant.
  if (found.has('storm')) found.delete('strongWind');
  const order: WarningKind[] = ['storm', 'thunder', 'heavyRain', 'snowIce', 'strongWind', 'frost', 'heat'];
  return order.flatMap((k) => (found.get(k) ? [found.get(k) as ForecastWarning] : []));
}

/** Barometric altitude (m) from station pressure and sea-level pressure (hPa), international standard atmosphere. */
export function barometricAltitude(pressureHpa: number, seaLevelHpa = 1013.25): number {
  return 44330 * (1 - Math.pow(pressureHpa / seaLevelHpa, 1 / 5.255));
}

/** 8-point compass label key for a heading in degrees (0 = north). */
export function cardinalKey(deg: number): 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' {
  const keys = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
  return keys[Math.round((((deg % 360) + 360) % 360) / 45) % 8] ?? 'N';
}

const COMPASS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
/** Eight-point compass key for the direction the wind blows from (degrees). */
export function windCompass(deg: number): (typeof COMPASS)[number] {
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8] ?? 'n';
}

/** Visibility label parts: metres under 1 km, else km (one decimal under 10 km). */
export function visibilityParts(m: number): { unit: 'm' | 'km'; value: number; digits: 0 | 1 } {
  if (m < 1000) return { unit: 'm', value: Math.round(m / 50) * 50, digits: 0 };
  return m < 10_000 ? { unit: 'km', value: m / 1000, digits: 1 } : { unit: 'km', value: m / 1000, digits: 0 };
}
