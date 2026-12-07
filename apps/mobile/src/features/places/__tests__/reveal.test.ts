import { usePlaceFilters } from '../filterStore';

describe('reveal', () => {
  beforeEach(() => usePlaceFilters.getState().clear());
  const s = () => usePlaceFilters.getState();

  it('turns on the category of an opened place', () => {
    s().reveal('nature', 'lake');
    expect(s().categories).toEqual(['nature']);
    expect(s().subcategories).toEqual([]);
  });

  it('adds the subcategory only when that category is narrowed, and drops accommodation amenities', () => {
    s().toggleCategory('nature');
    s().toggleSubcategory('summit');
    s().reveal('nature', 'lake');
    expect(s().subcategories).toEqual(['summit', 'lake']);
    s().toggleCategory('accommodation');
    s().toggleAmenity('wifi');
    s().reveal('accommodation', 'campsite');
    expect(s().amenities).toEqual([]);
    expect(s().subcategories).toEqual(['summit', 'lake']);
  });
});
