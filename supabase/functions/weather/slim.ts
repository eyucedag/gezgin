// Pure transform of MET Norway Locationforecast JSON into the compact shape the app uses (unit-tested).
export type Num = number | null;
export const num = (v: unknown): Num => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === 'string' && /^[a-z_]{1,40}$/.test(v) ? v : null);

/** Keep only what the app shows. */
export function slim(met: { properties?: { meta?: { updated_at?: string }; timeseries?: unknown[] } }) {
  const series = (met.properties?.timeseries ?? []).flatMap((raw) => {
    const t = raw as { time?: string; data?: Record<string, { details?: Record<string, unknown>; summary?: Record<string, unknown> }> };
    if (typeof t.time !== 'string' || !t.data) return [];
    const i = t.data.instant?.details ?? {};
    const h1 = t.data.next_1_hours;
    const h6 = t.data.next_6_hours;
    return [{
      time: t.time,
      temp: num(i.air_temperature),
      wind: num(i.wind_speed),
      windDir: num(i.wind_from_direction),
      humidity: num(i.relative_humidity),
      pressure: num(i.air_pressure_at_sea_level),
      cloud: num(i.cloud_area_fraction),
      symbol1h: str(h1?.summary?.symbol_code),
      precip1h: num(h1?.details?.precipitation_amount),
      symbol6h: str(h6?.summary?.symbol_code),
      precip6h: num(h6?.details?.precipitation_amount),
    }];
  });
  return { updatedAt: met.properties?.meta?.updated_at ?? null, series };
}


/** Open-Meteo hourly visibility (metres) keyed by UTC hour, e.g. "2026-12-06T13". */
export function visibilityByHour(om: unknown): Map<string, number> {
  const out = new Map<string, number>();
  const h = (om as { hourly?: { time?: unknown; visibility?: unknown } } | null)?.hourly;
  if (!h || !Array.isArray(h.time) || !Array.isArray(h.visibility)) return out;
  h.time.forEach((t, i) => {
    const v = num((h.visibility as unknown[])[i]);
    if (typeof t === 'string' && v !== null && v >= 0) out.set(t.slice(0, 13), v);
  });
  return out;
}

/** Adds `visibility` (metres or null) to each MET entry. */
export function withVisibility<T extends { time: string }>(series: T[], vis: Map<string, number>): (T & { visibility: Num })[] {
  return series.map((e) => ({ ...e, visibility: vis.get(e.time.slice(0, 13)) ?? null }));
}
