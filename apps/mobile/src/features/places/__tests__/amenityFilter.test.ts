import { applyAmenityFilter, applyFilters, usePlaceFilters, withOpenPlace } from '../filterStore';

const pts = [
  { id: 'a', lng: 0, lat: 0, c: 'accommodation', s: 'campsite', t: false },
  { id: 'b', lng: 0, lat: 0, c: 'accommodation', s: 'campsite', t: false },
  { id: 'c', lng: 0, lat: 0, c: 'accommodation', s: 'campsite', t: false },
];
const data = new Map([
  ['a', ['amenity_water', 'amenity_toilet']],
  ['b', ['amenity_water']],
]);

describe('applyAmenityFilter', () => {
  it('keeps places having every selected amenity', () => {
    expect(applyAmenityFilter(pts, ['amenity_water', 'amenity_toilet'], data).map((p) => p.id)).toEqual(['a']);
    expect(applyAmenityFilter(pts, ['amenity_water'], data).map((p) => p.id)).toEqual(['a', 'b']);
  });
  it('is a no-op without a selection or while loading', () => {
    expect(applyAmenityFilter(pts, [], data)).toHaveLength(3);
    expect(applyAmenityFilter(pts, ['amenity_water'], undefined)).toHaveLength(3);
  });
});

describe('amenity filter scope', () => {
  it('leaves other categories alone', () => {
    const mixed = [...pts, { id: 'n', lng: 0, lat: 0, c: 'nature', s: 'waterfall', t: false }];
    expect(applyAmenityFilter(mixed, ['amenity_toilet'], data).map((p) => p.id)).toEqual(['a', 'n']);
  });
  it('clears amenity choices when accommodation is turned off', () => {
    const s = usePlaceFilters.getState();
    s.clear();
    s.toggleCategory('accommodation');
    s.toggleAmenity('amenity_water');
    usePlaceFilters.getState().toggleCategory('nature');
    expect(usePlaceFilters.getState().amenities).toEqual(['amenity_water']);
    usePlaceFilters.getState().toggleCategory('accommodation');
    expect(usePlaceFilters.getState().amenities).toEqual([]);
  });
});

describe('open place stays visible', () => {
  const all = [...pts, { id: 'n', lng: 0, lat: 0, c: 'nature', s: 'waterfall', t: false }];
  it('a place opened from a list shows even with every filter off', () => {
    const visible = applyFilters(all, [], [], () => undefined);
    expect(visible).toEqual([]);
    expect(withOpenPlace(visible, all, 'n').map((p) => p.id)).toEqual(['n']);
  });
  it('is not added twice and does nothing without an open place', () => {
    expect(withOpenPlace(all, all, 'n')).toHaveLength(4);
    expect(withOpenPlace([], all, null)).toEqual([]);
    expect(withOpenPlace([], all, 'missing')).toEqual([]);
  });
});

describe('places in several subcategories', () => {
  const catOf = (sub: string) => ({ viewpoint: 'nature', campsite: 'accommodation', waterfall: 'nature' })[sub];
  const multi = { id: 'm', lng: 0, lat: 0, c: 'nature', s: 'viewpoint', x: ['campsite'] };
  it('shows a place when an extra subcategory matches the filter', () => {
    expect(applyFilters([multi], ['accommodation'], [], catOf).map((p) => p.id)).toEqual(['m']);
    expect(applyFilters([multi], ['accommodation'], ['campsite'], catOf).map((p) => p.id)).toEqual(['m']);
    expect(applyFilters([multi], ['nature'], ['waterfall'], catOf)).toEqual([]);
  });
  it('applies amenity filters to places with an accommodation extra', () => {
    expect(applyAmenityFilter([multi], ['amenity_shower'], new Map())).toEqual([]);
    expect(applyAmenityFilter([multi], ['amenity_shower'], new Map([['m', ['amenity_shower']]])).map((p) => p.id)).toEqual(['m']);
  });
});
