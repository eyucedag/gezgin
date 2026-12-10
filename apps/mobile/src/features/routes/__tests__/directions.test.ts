import { DIRECTIONS_MAX_WAYPOINTS, directionsUrl, travelModeOf } from '../directions';
import { modesOf, toggleMode } from '../modes';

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

describe('travel types', () => {
  it('picks one Google travel mode for several types', () => {
    expect(travelModeOf(['walking', 'bicycle'])).toBe('bicycling');
    expect(travelModeOf(['walking', 'hitchhiking'])).toBe('driving');
    expect(travelModeOf(['caravan'])).toBe('driving');
    expect(travelModeOf(['walking'])).toBe('walking');
    expect(travelModeOf(['walking', 'bus'])).toBe('transit');
    expect(travelModeOf(['bus', 'ferry'])).toBe('driving');
  });
  it('reads older copies that only have mode', () => {
    expect(modesOf({ mode: 'car' })).toEqual(['car']);
    expect(modesOf({ mode: 'car', modes: ['caravan', 'bogus', 'walking'] })).toEqual(['caravan', 'walking']);
    expect(modesOf({ mode: 'bogus' })).toEqual([]);
  });
  it('keeps at least one type selected', () => {
    expect(toggleMode(['car'], 'car')).toEqual(['car']);
    expect(toggleMode(['car'], 'caravan')).toEqual(['car', 'caravan']);
    expect(toggleMode(['car', 'caravan'], 'car')).toEqual(['caravan']);
  });
});
