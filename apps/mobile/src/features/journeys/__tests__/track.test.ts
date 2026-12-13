import { elevationStep, acceptFix, averageSpeedKmh, formatDuration, passedStops, projectTrack, type TrackPoint } from '../track';

const p = (seq: number, t: number, lat: number, acc: number | null = 5): TrackPoint => ({ seq, t, lng: 29, lat, acc });

describe('acceptFix (GPS filtering)', () => {
  it('keeps the first good fix and drops inaccurate ones', () => {
    expect(acceptFix(null, p(0, 0, 41)).keep).toBe(true);
    expect(acceptFix(null, p(0, 0, 41, 80)).keep).toBe(false);
  });
  it('ignores jitter while standing still', () => {
    expect(acceptFix(p(0, 0, 41), p(1, 10_000, 41.00002)).keep).toBe(false); // ~2 m
  });
  it('drops impossible jumps', () => {
    expect(acceptFix(p(0, 0, 41), p(1, 1_000, 41.01)).keep).toBe(false); // ~1.1 km in 1 s
  });
  it('adds distance and moving time for normal walking', () => {
    const r = acceptFix(p(0, 0, 41), p(1, 60_000, 41.001)); // ~111 m in a minute
    expect(r.keep).toBe(true);
    expect(Math.round(r.addDistanceM)).toBe(111);
    expect(r.addMovingS).toBe(60);
  });
  it('does not count long gaps (app in background) as moving time', () => {
    const r = acceptFix(p(0, 0, 41), p(1, 600_000, 41.005));
    expect(r.keep).toBe(true);
    expect(r.addMovingS).toBe(0);
  });
});

describe('passedStops', () => {
  it('marks stops the track came near', () => {
    const track = [{ lng: 29, lat: 41 }, { lng: 29, lat: 41.01 }];
    expect(passedStops(track, [{ lng: 29, lat: 41.0005 }, { lng: 29, lat: 41.02 }, { lng: 29.0005, lat: 41.01 }])).toEqual([0, 2]);
  });
});

describe('formatDuration', () => {
  it('formats hours and minutes', () => {
    expect(formatDuration(3900, { h: 'sa', m: 'dk' })).toBe('1 sa 05 dk');
    expect(formatDuration(420, { h: 'sa', m: 'dk' })).toBe('7 dk');
  });
});

describe('summary card helpers', () => {
  it('projects a track into the box and keeps it inside', () => {
    const pts = Array.from({ length: 50 }, (_, i) => ({ lng: 29 + i * 0.001, lat: 41 + Math.sin(i / 5) * 0.002 }));
    const out = projectTrack(pts, 280, 220, 16);
    expect(out).not.toBeNull();
    for (const xy of (out ?? '').split(' ')) {
      const [x, y] = xy.split(',').map(Number);
      expect(x).toBeGreaterThanOrEqual(15);
      expect(x).toBeLessThanOrEqual(265);
      expect(y).toBeGreaterThanOrEqual(15);
      expect(y).toBeLessThanOrEqual(205);
    }
  });
  it('thins very long tracks and returns null for no shape', () => {
    const pts = Array.from({ length: 5000 }, (_, i) => ({ lng: 29 + i * 0.0001, lat: 41 }));
    expect((projectTrack(pts, 280, 220, 16) ?? '').split(' ').length).toBeLessThanOrEqual(301);
    expect(projectTrack([{ lng: 1, lat: 1 }], 280, 220, 16)).toBeNull();
    expect(projectTrack([{ lng: 1, lat: 1 }, { lng: 1, lat: 1 }], 280, 220, 16)).toBeNull();
  });
  it('computes average speed only while moving', () => {
    expect(averageSpeedKmh(5000, 3600)).toBeCloseTo(5, 5);
    expect(averageSpeedKmh(5000, 0)).toBeNull();
  });
});

describe('elevationStep', () => {
  const run = (alts: (number | null)[], acc: number | null = 5) =>
    alts.reduce((s, a) => elevationStep(s, a, acc), { ref: null as number | null, up: 0, down: 0 });
  it('ignores jitter below the step and counts real climbs and descents', () => {
    expect(run([100, 104, 98, 103])).toEqual({ ref: 100, up: 0, down: 0 });
    expect(run([100, 120, 150, 130])).toEqual({ ref: 130, up: 50, down: 20 });
  });
  it('skips fixes without altitude or with poor vertical accuracy', () => {
    expect(run([100, null, 200])).toEqual({ ref: 200, up: 100, down: 0 });
    expect(run([100, 200], 80)).toEqual({ ref: null, up: 0, down: 0 });
  });
});
