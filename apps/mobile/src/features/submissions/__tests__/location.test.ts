import { parseEwkbPoint, parseLocation } from '@gezgin/shared';

describe('geography decoding', () => {
  it('decodes the exact hex EWKB PostGIS returns', () => {
    // SELECT st_setsrid(st_makepoint(29.0123, 41.0456), 4326)::geography  (PostGIS 3, verified locally)
    const p = parseEwkbPoint('0101000020E6100000A5BDC11726033D404B598638D6854440');
    expect(p?.lng).toBeCloseTo(29.0123, 6);
    expect(p?.lat).toBeCloseTo(41.0456, 6);
  });
  it('accepts GeoJSON and WKT, rejects junk', () => {
    expect(parseLocation({ type: 'Point', coordinates: [30, 40] })).toEqual({ lng: 30, lat: 40 });
    expect(parseLocation('POINT(30.5 40.25)')).toEqual({ lng: 30.5, lat: 40.25 });
    expect(parseLocation('not-a-point')).toBeNull();
    expect(parseLocation(null)).toBeNull();
    // A linestring header must not be read as a point
    expect(parseEwkbPoint('0102000020E61000000200000000000000000000000000000000000000')).toBeNull();
  });
});
