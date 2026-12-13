// Pure rules of the `weather-alerts` Edge Function (no Deno APIs), tested with evaluate.test.mjs.
// Thresholds (owner approved 2026-12-13): thunderstorm, wind >= 14 m/s (~50 km/h), rain >= 10 mm on the day,
// max temperature >= 35 °C, min temperature <= -5 °C. Daytime = 06:00-22:00 Türkiye time (UTC+3, no DST).
export type Kind = 'storm' | 'wind' | 'rain' | 'heat' | 'cold';
export interface Point {
  time: string;
  temp: number | null;
  wind: number | null;
  symbol1h: string | null;
  precip1h: number | null;
  symbol6h: string | null;
  precip6h: number | null;
}
export const LIMITS = { wind: 14, rain: 10, heat: 35, cold: -5 } as const;

/** The most serious alert for one local day (YYYY-MM-DD), or null when nothing crosses a threshold. */
export function evaluate(series: Point[], day: string): Kind | null {
  const start = Date.parse(`${day}T06:00:00+03:00`);
  const end = Date.parse(`${day}T22:00:00+03:00`);
  const pts = series.filter((p) => {
    const t = Date.parse(p.time);
    return t >= start && t <= end;
  });
  if (pts.length === 0) return null;
  const temps = pts.flatMap((p) => (p.temp === null ? [] : [p.temp]));
  const winds = pts.flatMap((p) => (p.wind === null ? [] : [p.wind]));
  const rain = pts.reduce((s, p) => s + (p.precip1h ?? p.precip6h ?? 0), 0);
  if (pts.some((p) => (p.symbol1h ?? p.symbol6h ?? '').includes('thunder'))) return 'storm';
  if (winds.length > 0 && Math.max(...winds) >= LIMITS.wind) return 'wind';
  if (rain >= LIMITS.rain) return 'rain';
  if (temps.length > 0 && Math.max(...temps) >= LIMITS.heat) return 'heat';
  if (temps.length > 0 && Math.min(...temps) <= LIMITS.cold) return 'cold';
  return null;
}
