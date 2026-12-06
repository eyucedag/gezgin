type Dated = { starts_on: string | null; ends_on: string | null; updated_at: string };

const DAY = 86_400_000;
const dayValue = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

/** Days between `today` and the route's date range (0 if today falls inside it); null when the route has no dates. */
export function daysFromRange(r: Dated, today: string): number | null {
  const s = r.starts_on ?? r.ends_on;
  const e = r.ends_on ?? r.starts_on;
  if (!s || !e) return null;
  const t = dayValue(today);
  const a = dayValue(s);
  const b = dayValue(e);
  if (t >= a && t <= b) return 0;
  return Math.round(Math.min(Math.abs(a - t), Math.abs(b - t)) / DAY);
}

/** Routes closest to today (by start/end date) first; undated routes last, most recently edited first. */
export function sortRoutesByDate<T extends Dated>(routes: readonly T[], today: string): T[] {
  return [...routes].sort((x, y) => {
    const dx = daysFromRange(x, today);
    const dy = daysFromRange(y, today);
    if (dx !== null && dy !== null && dx !== dy) return dx - dy;
    if (dx === null && dy !== null) return 1;
    if (dy === null && dx !== null) return -1;
    if (dx !== null && dy !== null) return (x.starts_on ?? '').localeCompare(y.starts_on ?? '');
    return y.updated_at.localeCompare(x.updated_at);
  });
}
