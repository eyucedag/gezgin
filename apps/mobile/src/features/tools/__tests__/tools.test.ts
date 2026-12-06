import { barometricAltitude, cardinalKey, dailySummaries, forecastWarnings, nextHours, symbolBase, type ForecastEntry } from '../weather';
import { sosPattern } from '../sos';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

const entry = (time: string, over: Partial<ForecastEntry> = {}): ForecastEntry => ({
  time,
  temp: 15,
  wind: 3,
  windDir: 180,
  humidity: 60,
  pressure: 1013,
  cloud: 20,
  symbol1h: 'clearsky_day',
  precip1h: 0,
  symbol6h: 'clearsky_day',
  precip6h: 0,
  ...over,
});

describe('weather helpers', () => {
  const now = new Date('2026-12-01T10:20:00Z');
  const series = [
    entry('2026-12-01T10:00:00Z'),
    entry('2026-12-01T11:00:00Z', { wind: 15 }),
    entry('2026-12-01T12:00:00Z', { wind: 22, precip1h: 12, symbol1h: 'heavyrainandthunder' }),
    entry('2026-12-01T13:00:00Z', { temp: -1 }),
    entry('2026-12-03T12:00:00Z', { symbol1h: null, precip1h: null, symbol6h: 'snow', precip6h: 4 }),
  ];
  it('strips day/night from symbols', () => {
    expect(symbolBase('partlycloudy_night')).toBe('partlycloudy');
    expect(symbolBase('rain')).toBe('rain');
  });
  it('lists the next hours', () => {
    expect(nextHours(series, now, 3).map((e) => e.time)).toEqual(['2026-12-01T10:00:00Z', '2026-12-01T11:00:00Z', '2026-12-01T12:00:00Z']);
  });
  it('derives forecast warnings; a storm replaces "strong wind"', () => {
    const w = forecastWarnings(series, now);
    expect(w.map((x) => x.kind)).toEqual(['storm', 'thunder', 'heavyRain', 'frost']);
    expect(w.find((x) => x.kind === 'storm')?.value).toBe(22);
  });
  it('summarises days with 6-hour precipitation later in the series', () => {
    const days = dailySummaries(series);
    expect(days).toHaveLength(2);
    expect(days[1]?.precip).toBe(4);
    expect(days[1]?.symbol).toBe('snow');
  });
  it('computes barometric altitude and compass labels', () => {
    expect(Math.round(barometricAltitude(1013.25))).toBe(0);
    expect(Math.round(barometricAltitude(899))).toBeGreaterThan(990);
    expect(cardinalKey(0)).toBe('N');
    expect(cardinalKey(359)).toBe('N');
    expect(cardinalKey(135)).toBe('SE');
    expect(cardinalKey(-90)).toBe('W');
  });
});

describe('SOS pattern', () => {
  it('is · · · – – – · · · with standard Morse timing', () => {
    const p = sosPattern(100);
    expect(p.filter((s) => s.on).map((s) => s.ms)).toEqual([100, 100, 100, 300, 300, 300, 100, 100, 100]);
    expect(p.at(-1)).toEqual({ on: false, ms: 700 });
    expect(p.reduce((a, s) => a + s.ms, 0)).toBe(100 * (15 + 6 + 6 + 7)) // 15 on, 6 intra-letter, 6 between letters, 7 word gap;
  });
});

describe('weather icons', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { weatherIconName } = require('../WeatherIcon') as typeof import('../WeatherIcon');
  it('maps MET symbols to icon families', () => {
    expect(weatherIconName('clearsky_night')).toBe('moon');
    expect(weatherIconName('clearsky_day')).toBe('sun');
    expect(weatherIconName('heavyrainandthunder')).toBe('thunder');
    expect(weatherIconName('lightsleetshowers_day')).toBe('snow');
    expect(weatherIconName('lightrain')).toBe('drizzle');
    expect(weatherIconName('rainshowers_day')).toBe('rain');
    expect(weatherIconName(null)).toBe('cloud');
  });
});

describe('windCompass', () => {
  it('maps degrees to eight points', () => {
    const { windCompass } = jest.requireActual<typeof import('../weather')>('../weather');
    expect([0, 44, 90, 180, 225, 315, 359, -45].map(windCompass)).toEqual(['n', 'ne', 'e', 's', 'sw', 'nw', 'n', 'nw']);
  });
});

describe('visibilityParts', () => {
  it('uses metres under 1 km and km above', () => {
    const { visibilityParts } = jest.requireActual<typeof import('../weather')>('../weather');
    expect(visibilityParts(780)).toEqual({ unit: 'm', value: 800, digits: 0 });
    expect(visibilityParts(4520)).toEqual({ unit: 'km', value: 4.52, digits: 1 });
    expect(visibilityParts(24140).digits).toBe(0);
  });
});
