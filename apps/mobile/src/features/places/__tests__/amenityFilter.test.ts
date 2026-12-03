import { applyAmenityFilter } from '../filterStore';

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
