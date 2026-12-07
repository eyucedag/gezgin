import { usePlaceFilters } from '../filterStore';

describe('emergency filter', () => {
  beforeEach(() => usePlaceFilters.getState().clear());

  it('toggles the layer and its kinds; turning it off or clearing resets kinds', () => {
    const s = () => usePlaceFilters.getState();
    s().toggleEmergency();
    s().toggleEmergencyKind('hospital');
    s().toggleEmergencyKind('fire_station');
    expect(s().emergency).toBe(true);
    expect(s().emergencyKinds).toEqual(['hospital', 'fire_station']);
    s().toggleEmergencyKind('hospital');
    expect(s().emergencyKinds).toEqual(['fire_station']);
    s().toggleEmergency();
    expect(s().emergency).toBe(false);
    expect(s().emergencyKinds).toEqual([]);
    s().toggleEmergency();
    s().toggleEmergencyKind('police');
    s().clear();
    expect(s().emergency).toBe(false);
    expect(s().emergencyKinds).toEqual([]);
  });
});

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
