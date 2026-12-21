import type { MapPlacePoint } from '../../map/bridge';
import { DAILY_COUNT, hash32, localDayKey, pickDailyPlaces } from '../daily';

const here = { lat: 41.0, lng: 29.0 };
const subs = ['viewpoint', 'waterfall', 'lake', 'cave', 'museum', 'beach'];

function point(i: number, dLat = 0.01, sub = subs[i % subs.length]!): MapPlacePoint {
  return { id: `p${i}`, lat: here.lat + dLat * ((i % 5) / 5), lng: here.lng + 0.01 * ((i % 3) / 3), c: 'nature', s: sub, t: false };
}
const many = Array.from({ length: 40 }, (_, i) => point(i));
const opts = { dayKey: '2026-12-21', userKey: 'u1', location: here };

describe('pickDailyPlaces', () => {
  it('returns five places and is stable for the same day and user, whatever the input order', () => {
    const a = pickDailyPlaces(many, opts);
    expect(a).toHaveLength(DAILY_COUNT);
    expect(pickDailyPlaces([...many].reverse(), opts).map((p) => p.id)).toEqual(a.map((p) => p.id));
  });

  it('changes on another day', () => {
    const today = pickDailyPlaces(many, opts).map((p) => p.id).join();
    const days = ['2026-12-22', '2026-12-23', '2026-12-24'].map((d) => pickDailyPlaces(many, { ...opts, dayKey: d }).map((p) => p.id).join());
    expect(days.some((d) => d !== today)).toBe(true);
  });

  it('keeps to about 10 km, widening to 25 km only when too few are near', () => {
    const near = [point(1), point(2)];
    const mid = [{ ...point(3), lat: here.lat + 0.15 }, { ...point(4), lat: here.lat + 0.16 }, { ...point(5), lat: here.lat + 0.17 }];
    const far = { ...point(6), lat: here.lat + 0.5 };
    const ids = pickDailyPlaces([...near, ...mid, far], opts).map((p) => p.id);
    expect(ids).toHaveLength(5);
    expect(ids).not.toContain('p6');
    const plenty = Array.from({ length: 8 }, (_, i) => point(i));
    const withMid = pickDailyPlaces([...plenty, ...mid], opts).map((p) => p.id);
    expect(withMid.some((id) => ['p3', 'p4', 'p5'].includes(id) && !plenty.some((p) => p.id === id))).toBe(false);
  });

  it('prefers variety: at most two of one subcategory while others exist', () => {
    const mixed = [...Array.from({ length: 20 }, (_, i) => point(i, 0.01, 'viewpoint')), point(100, 0.01, 'cave'), point(101, 0.01, 'lake'), point(102, 0.01, 'museum')];
    const picked = pickDailyPlaces(mixed, opts);
    expect(picked).toHaveLength(5);
    expect(picked.filter((p) => p.s === 'viewpoint').length).toBeLessThanOrEqual(2);
  });

  it('fills up with repeated subcategories when nothing else is around, and handles an empty area', () => {
    const same = Array.from({ length: 9 }, (_, i) => point(i, 0.01, 'viewpoint'));
    expect(pickDailyPlaces(same, opts)).toHaveLength(5);
    expect(pickDailyPlaces([], opts)).toEqual([]);
  });
});

describe('city picks', () => {
  it('has no distance limit when the candidates are already from the city, and skips travel needs', () => {
    const far = Array.from({ length: 12 }, (_, i) => ({ ...point(i), lat: here.lat + 1 + i * 0.01 }));
    expect(pickDailyPlaces(far, opts)).toHaveLength(0);
    expect(pickDailyPlaces(far, { ...opts, anywhere: true })).toHaveLength(5);
    const water = Array.from({ length: 12 }, (_, i) => ({ ...point(i, 0.01, 'water'), c: 'travel_needs' }));
    expect(pickDailyPlaces([...water, point(50)], { ...opts, anywhere: true }).map((p) => p.id)).toEqual(['p50']);
  });
});

describe('helpers', () => {
  it('formats the local day', () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('hashes deterministically', () => {
    expect(hash32('a')).toBe(hash32('a'));
    expect(hash32('a')).not.toBe(hash32('b'));
  });
});
