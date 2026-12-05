/**
 * Sun and moon positions computed on the phone (no network, works offline).
 * Formulas follow Vladimir Agafonkin's SunCalc (BSD-2-Clause), based on https://aa.quae.nl/en/reken/zonpositie.html.
 * Accuracy is about a minute for sun times, which is plenty for planning a walk.
 */

const PI = Math.PI;
const rad = PI / 180;
const DAY_MS = 86_400_000;
const J1970 = 2440588;
const J2000 = 2451545;
const OBLIQUITY = rad * 23.4397;

const toJulian = (date: Date) => date.valueOf() / DAY_MS - 0.5 + J1970;
const fromJulian = (j: number) => new Date((j + 0.5 - J1970) * DAY_MS);
const toDays = (date: Date) => toJulian(date) - J2000;

const declination = (l: number, b: number) => Math.asin(Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l));
const rightAscension = (l: number, b: number) => Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY), Math.cos(l));
const solarMeanAnomaly = (d: number) => rad * (357.5291 + 0.98560028 * d);
function eclipticLongitude(m: number) {
  const center = rad * (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m));
  const perihelion = rad * 102.9372;
  return m + center + perihelion + PI;
}

const J0 = 0.0009;
const julianCycle = (d: number, lw: number) => Math.round(d - J0 - lw / (2 * PI));
const approxTransit = (ht: number, lw: number, n: number) => J0 + (ht + lw) / (2 * PI) + n;
const solarTransitJ = (ds: number, m: number, l: number) => J2000 + ds + 0.0053 * Math.sin(m) - 0.0069 * Math.sin(2 * l);
const hourAngle = (h: number, phi: number, dec: number) => Math.acos((Math.sin(h) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));

export interface SunTimes {
  /** null when the sun does not rise / set that day (polar day or night). */
  sunrise: Date | null;
  sunset: Date | null;
  /** Morning golden hour ends / evening golden hour starts (sun 6° above the horizon). */
  goldenMorningEnd: Date | null;
  goldenEveningStart: Date | null;
  solarNoon: Date;
}

const valid = (d: Date) => (Number.isFinite(d.valueOf()) ? d : null);

/** Sun times for the day that contains `date`, at the given place. */
export function sunTimes(date: Date, lat: number, lng: number): SunTimes {
  const lw = rad * -lng;
  const phi = rad * lat;
  const d = toDays(date);
  const n = julianCycle(d, lw);
  const ds = approxTransit(0, lw, n);
  const m = solarMeanAnomaly(ds);
  const l = eclipticLongitude(m);
  const dec = declination(l, 0);
  const jNoon = solarTransitJ(ds, m, l);
  const pair = (angle: number) => {
    const w = hourAngle(angle * rad, phi, dec);
    const jSet = solarTransitJ(approxTransit(w, lw, n), m, l);
    return { rise: valid(fromJulian(jNoon - (jSet - jNoon))), set: valid(fromJulian(jSet)) };
  };
  const horizon = pair(-0.833);
  const golden = pair(6);
  return { sunrise: horizon.rise, sunset: horizon.set, goldenMorningEnd: golden.rise, goldenEveningStart: golden.set, solarNoon: fromJulian(jNoon) };
}

function sunCoords(d: number) {
  const l = eclipticLongitude(solarMeanAnomaly(d));
  return { dec: declination(l, 0), ra: rightAscension(l, 0) };
}

function moonCoords(d: number) {
  const l0 = rad * (218.316 + 13.176396 * d);
  const m = rad * (134.963 + 13.064993 * d);
  const f = rad * (93.272 + 13.22935 * d);
  const l = l0 + rad * 6.289 * Math.sin(m);
  const b = rad * 5.128 * Math.sin(f);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385001 - 20905 * Math.cos(m) };
}

export interface MoonIllumination {
  /** Lit part of the disc, 0–1. */
  fraction: number;
  /** 0 new moon → 0.25 first quarter → 0.5 full → 0.75 last quarter → 1 new. */
  phase: number;
}

export function moonIllumination(date: Date): MoonIllumination {
  const d = toDays(date);
  const s = sunCoords(d);
  const mo = moonCoords(d);
  const sunDist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(mo.dec) + Math.cos(s.dec) * Math.cos(mo.dec) * Math.cos(s.ra - mo.ra));
  const inc = Math.atan2(sunDist * Math.sin(phi), mo.dist - sunDist * Math.cos(phi));
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - mo.ra), Math.sin(s.dec) * Math.cos(mo.dec) - Math.cos(s.dec) * Math.sin(mo.dec) * Math.cos(s.ra - mo.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / PI };
}

export const MOON_PHASES = ['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous', 'full', 'waningGibbous', 'lastQuarter', 'waningCrescent'] as const;
export type MoonPhaseName = (typeof MOON_PHASES)[number];

/** Name of the phase; the four main phases cover about a day either side. */
export function moonPhaseName(phase: number): MoonPhaseName {
  const p = ((phase % 1) + 1) % 1;
  const near = (x: number) => Math.abs(p - x) < 0.034;
  if (p < 0.034 || p > 0.966) return 'new';
  if (near(0.25)) return 'firstQuarter';
  if (near(0.5)) return 'full';
  if (near(0.75)) return 'lastQuarter';
  if (p < 0.25) return 'waxingCrescent';
  if (p < 0.5) return 'waxingGibbous';
  if (p < 0.75) return 'waningGibbous';
  return 'waningCrescent';
}

/** Next moment the moon is full (within ~1 hour), searching up to 31 days ahead. */
export function nextFullMoon(from: Date): Date {
  const step = 3_600_000;
  let best = from;
  let bestFraction = -1;
  // Coarse: the brightest hour in the coming days, after the phase passes 0.5.
  for (let t = from.valueOf(); t < from.valueOf() + 31 * DAY_MS; t += step) {
    const m = moonIllumination(new Date(t));
    if (m.fraction > bestFraction && m.phase <= 0.5) {
      bestFraction = m.fraction;
      best = new Date(t);
    }
    if (bestFraction > 0.9 && m.phase > 0.5) break;
  }
  return best;
}
