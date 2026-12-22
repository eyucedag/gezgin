import { buildVisiblePlaces, isDenseSpan, isFilterEmpty } from '../useMapData';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

const p = (id: string, s: string, c: string) => ({ id, lng: 30, lat: 36, c, s, t: false });

describe('map data rules (locked before the map screen split)', () => {
  it('switches from heat layer to markers when the screen spans less than 100 km', () => {
    expect(isDenseSpan(150)).toBe(true);
    expect(isDenseSpan(100)).toBe(true);
    expect(isDenseSpan(99)).toBe(false);
  });
  const base = { categories: ['nature'], subcategories: [], amenities: [], amenityData: undefined, selectedPlace: null };
  const points = [p('a', 'waterfall', 'nature'), p('b', 'campsite', 'accommodation')];
  it('draws no markers while zoomed out', () => {
    expect(buildVisiblePlaces({ ...base, dense: true, points })).toEqual([]);
  });
  it('filters by category and keeps the open place visible', () => {
    expect(buildVisiblePlaces({ ...base, dense: false, points }).map((x) => x.id)).toEqual(['a']);
    expect(buildVisiblePlaces({ ...base, dense: false, points, selectedPlace: 'b' }).map((x) => x.id).sort()).toEqual(['a', 'b']);
  });
  it('shows "no results" only after the current mode has loaded', () => {
    const e = { ready: true, categoryCount: 1, densityLoaded: true, densityCount: 0, placesLoaded: false, placeCount: 0 };
    expect(isFilterEmpty({ ...e, dense: true })).toBe(true);
    expect(isFilterEmpty({ ...e, dense: false })).toBe(false);
    expect(isFilterEmpty({ ...e, dense: true, categoryCount: 0 })).toBe(false);
  });
});
