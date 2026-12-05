import { moonIllumination, moonPhaseName, nextFullMoon, sunTimes } from '../astro';

const minutesBetween = (a: Date | null, iso: string) => Math.abs((a?.valueOf() ?? NaN) - new Date(iso).valueOf()) / 60_000;

describe('sun times', () => {
  it('Istanbul on the June solstice (≈05:32 / 20:40 local)', () => {
    const t = sunTimes(new Date('2026-06-21T09:00:00Z'), 41.01, 28.98);
    expect(minutesBetween(t.sunrise, '2026-06-21T02:32:00Z')).toBeLessThan(4);
    expect(minutesBetween(t.sunset, '2026-06-21T17:40:00Z')).toBeLessThan(4);
    expect(t.goldenEveningStart!.valueOf()).toBeLessThan(t.sunset!.valueOf());
    expect(t.goldenMorningEnd!.valueOf()).toBeGreaterThan(t.sunrise!.valueOf());
  });
  it('Ankara in December (≈07:56 / 17:26 local)', () => {
    const t = sunTimes(new Date('2026-12-05T09:00:00Z'), 39.93, 32.86);
    expect(minutesBetween(t.sunrise, '2026-12-05T04:56:00Z')).toBeLessThan(6);
    expect(minutesBetween(t.sunset, '2026-12-05T14:26:00Z')).toBeLessThan(6);
  });
  it('polar night has no sunrise', () => {
    const t = sunTimes(new Date('2026-12-21T12:00:00Z'), 78.2, 15.6);
    expect(t.sunrise).toBeNull();
    expect(t.sunset).toBeNull();
  });
});

describe('moon', () => {
  it('full moon of 3 January 2026 and new moon of 18 January 2026', () => {
    const full = moonIllumination(new Date('2026-01-03T10:03:00Z'));
    expect(full.fraction).toBeGreaterThan(0.99);
    expect(moonPhaseName(full.phase)).toBe('full');
    const fresh = moonIllumination(new Date('2026-01-18T19:52:00Z'));
    expect(fresh.fraction).toBeLessThan(0.01);
    expect(moonPhaseName(fresh.phase)).toBe('new');
  });
  it('names the in-between phases', () => {
    expect(moonPhaseName(0.1)).toBe('waxingCrescent');
    expect(moonPhaseName(0.25)).toBe('firstQuarter');
    expect(moonPhaseName(0.4)).toBe('waxingGibbous');
    expect(moonPhaseName(0.6)).toBe('waningGibbous');
    expect(moonPhaseName(0.75)).toBe('lastQuarter');
    expect(moonPhaseName(0.9)).toBe('waningCrescent');
  });
  it('finds the next full moon', () => {
    const next = nextFullMoon(new Date('2025-12-25T00:00:00Z'));
    expect(minutesBetween(next, '2026-01-03T10:03:00Z')).toBeLessThan(12 * 60);
  });
});
