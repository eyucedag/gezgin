import { DIRECTIONS_MAX_WAYPOINTS, directionsUrl } from '../directions';

const p = (i: number) => ({ lat: 40 + i / 100, lng: 30 + i / 100 });

describe('directionsUrl', () => {
  it('needs at least one stop', () => {
    expect(directionsUrl([], 'car')).toBeNull();
    const u = new URL(directionsUrl([p(0)], 'car') ?? '');
    expect(u.searchParams.get('origin')).toBeNull();
    expect(u.searchParams.get('destination')).toBe('40.000000,30.000000');
  });
  it('starts at the current location, goes to the first stop and on through the others', () => {
    const u = new URL(directionsUrl([p(0), p(1), p(2), p(3)], 'hiking') ?? '');
    expect(u.searchParams.get('origin')).toBeNull();
    expect(u.searchParams.get('destination')).toBe('40.030000,30.030000');
    expect(u.searchParams.get('waypoints')).toBe('40.000000,30.000000|40.010000,30.010000|40.020000,30.020000');
    expect(u.searchParams.get('travelmode')).toBe('walking');
  });
  it('keeps at most the allowed number of waypoints', () => {
    const many = Array.from({ length: 30 }, (_, i) => p(i));
    const u = new URL(directionsUrl(many, 'bicycle') ?? '');
    expect(u.searchParams.get('waypoints')?.split('|')).toHaveLength(DIRECTIONS_MAX_WAYPOINTS);
    expect(u.searchParams.get('travelmode')).toBe('bicycling');
  });
});
