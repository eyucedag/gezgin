/** A point typed or pasted by a person: "39.92, 32.85", "39°55'N 32°51'E" or a Google Maps link. */
export interface ParsedPoint {
  lat: number;
  lng: number;
}

const valid = (lat: number, lng: number): ParsedPoint | null =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0)
    ? { lat, lng }
    : null;

const NUM = '(-?\\d{1,3}(?:[.,]\\d+)?)';

/** Decimal "lat, lng" (comma or space separated; decimal comma allowed when separated by ";" or space). */
function parseDecimal(text: string): ParsedPoint | null {
  const m = text.trim().match(new RegExp(`^${NUM}\\s*[,;\\s]\\s*${NUM}$`));
  if (m?.[1] && m[2]) return valid(Number(m[1].replace(',', '.')), Number(m[2].replace(',', '.')));
  return null;
}

/** Degrees-minutes-seconds: 39°55'12"N 32°51'00"E (minutes/seconds optional). */
function parseDms(text: string): ParsedPoint | null {
  const re = /(\d{1,3})\s*°\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*["″]\s*)?([NSEWKGDB])/gi;
  const parts = [...text.matchAll(re)];
  if (parts.length !== 2) return null;
  let lat: number | null = null;
  let lng: number | null = null;
  for (const p of parts) {
    const v = Number(p[1]) + Number((p[2] ?? '0').replace(',', '.')) / 60 + Number((p[3] ?? '0').replace(',', '.')) / 3600;
    const h = (p[4] ?? '').toUpperCase();
    // N/S/E/W and Turkish K(uzey)/G(üney)/D(oğu)/B(atı)
    if (h === 'N' || h === 'K') lat = v;
    else if (h === 'S' || h === 'G') lat = -v;
    else if (h === 'E' || h === 'D') lng = v;
    else if (h === 'W' || h === 'B') lng = -v;
  }
  return lat !== null && lng !== null ? valid(lat, lng) : null;
}

/** Google Maps URL: the place pin (!3d…!4d…) wins over the camera (@lat,lng), then q=/query=/ll=/destination=. */
export function parseGoogleMapsUrl(text: string): ParsedPoint | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (!/(^|\.)google\.[a-z.]+$|^goo\.gl$|^maps\.app\.goo\.gl$/.test(url.hostname)) return null;
  const full = decodeURIComponent(url.href);
  const pin = full.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pin?.[1] && pin[2]) return valid(Number(pin[1]), Number(pin[2]));
  for (const key of ['q', 'query', 'll', 'destination', 'center']) {
    const v = url.searchParams.get(key);
    const p = v ? parseDecimal(v.replace(/^loc:/, '')) : null;
    if (p) return p;
  }
  const at = full.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (at?.[1] && at[2]) return valid(Number(at[1]), Number(at[2]));
  return null;
}

/** Short share links (maps.app.goo.gl, goo.gl/maps) must be opened (followed) before they can be read. */
export function isShortMapsLink(text: string): boolean {
  return /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(text.trim());
}

/** Any of: Google Maps link, decimal or DMS coordinates. */
export function parsePointInput(text: string): ParsedPoint | null {
  return parseGoogleMapsUrl(text) ?? parseDecimal(text) ?? parseDms(text);
}

/** Place name from a Google Maps "/place/<name>/" link, if any. */
export function googleMapsPlaceName(text: string): string | null {
  const m = text.match(/\/maps\/place\/([^/@?]+)/);
  if (!m?.[1]) return null;
  try {
    return decodeURIComponent(m[1].replace(/\+/g, ' ')).slice(0, 120) || null;
  } catch {
    return null;
  }
}
