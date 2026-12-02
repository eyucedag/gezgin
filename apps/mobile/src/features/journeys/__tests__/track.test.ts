import { acceptFix, formatDuration, passedStops, type TrackPoint } from '../track';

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
