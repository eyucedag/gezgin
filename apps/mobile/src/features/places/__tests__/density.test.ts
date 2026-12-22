import { densityCellDeg, filterDensity } from '../density';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

const catOf = (s: string) => ({ campsite: 'accommodation', caravan_park: 'accommodation', waterfall: 'nature' })[s];

describe('filterDensity', () => {
  const cells = [
    { lng: 30.5, lat: 36.5, subcategory: 'campsite', n: 2 },
    { lng: 30.5, lat: 36.5, subcategory: 'caravan_park', n: 3 },
    { lng: 30.5, lat: 36.5, subcategory: 'waterfall', n: 1 },
    { lng: 31.5, lat: 36.5, subcategory: 'campsite', n: 4 },
  ];
  it('shows every category when none is chosen', () => {
    expect(filterDensity(cells, [], [], catOf)).toEqual([
      { lng: 30.5, lat: 36.5, n: 6 },
      { lng: 31.5, lat: 36.5, n: 4 },
    ]);
  });
  it('still skips cells of unknown subcategories when none is chosen', () => {
    expect(filterDensity([{ lng: 1, lat: 2, subcategory: 'retired', n: 9 }], [], [], catOf)).toEqual([]);
  });
  it('sums the chosen categories per cell', () => {
    expect(filterDensity(cells, ['accommodation'], [], catOf)).toEqual([
      { lng: 30.5, lat: 36.5, n: 5 },
      { lng: 31.5, lat: 36.5, n: 4 },
    ]);
  });
  it('narrows to chosen subcategories', () => {
    expect(filterDensity(cells, ['accommodation', 'nature'], ['caravan_park'], catOf)).toEqual([{ lng: 30.5, lat: 36.5, n: 4 }]);
  });
  it('cell size shrinks as you zoom in', () => {
    expect(densityCellDeg(4)).toBeGreaterThan(densityCellDeg(7));
  });
});
