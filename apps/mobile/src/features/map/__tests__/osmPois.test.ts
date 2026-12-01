import { parseMapEvent } from '../bridge';
import { isEmptyOsmFilter, osmFilterFor } from '../osmPois';

describe('osmFilterFor', () => {
  it('shows nothing without categories (and for categories without an OSM equivalent)', () => {
    expect(isEmptyOsmFilter(osmFilterFor([]))).toBe(true);
    expect(isEmptyOsmFilter(osmFilterFor(['work']))).toBe(true);
  });
  it('maps Gezgin categories to OpenMapTiles classes', () => {
    expect(osmFilterFor(['accommodation']).classes).toEqual(['campsite', 'lodging', 'shelter']);
    expect(osmFilterFor(['nature']).peaks).toBe(true);
  });
  it('hides viewpoints for culture only, shows them when nature is chosen too', () => {
    expect(osmFilterFor(['culture']).excludeSubclasses).toEqual(['viewpoint']);
    const both = osmFilterFor(['culture', 'nature']);
    expect(both.excludeSubclasses).toEqual([]);
    expect(both.subclasses).toContain('viewpoint');
  });
});

describe('osmPress bridge event', () => {
  const ok = { type: 'osmPress', name: 'Bodrum Kalesi', cls: 'castle', sub: null, lngLat: [27.43, 37.03] };
  it('accepts a plain POI', () => {
    expect(parseMapEvent(JSON.stringify(ok))).toEqual(ok);
  });
  it('rejects unexpected class strings and coordinates', () => {
    expect(parseMapEvent(JSON.stringify({ ...ok, cls: '<img src=x>' }))).toBeNull();
    expect(parseMapEvent(JSON.stringify({ ...ok, lngLat: [500, 0] }))).toBeNull();
  });
});
