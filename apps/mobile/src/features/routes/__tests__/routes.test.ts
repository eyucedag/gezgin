import { boundsOf, legDistances, toMapRoute, totalDistance } from '../routeGeo';
import { emptyDraft, useRouteDraft } from '../draftStore';

describe('route geometry (straight lines)', () => {
  const stops = [
    { lng: 29.0, lat: 41.0 },
    { lng: 29.0, lat: 41.01 },
    { lng: 29.0, lat: 41.03 },
  ];
  it('measures legs and total', () => {
    const legs = legDistances(stops);
    expect(legs).toHaveLength(2);
    expect(Math.round(legs[0] ?? 0)).toBe(1112);
    expect(Math.round(totalDistance(stops))).toBe(3336);
    expect(totalDistance([])).toBe(0);
  });
  it('bounds and map drawing', () => {
    expect(boundsOf(stops)).toEqual([29, 41, 29, 41.03]);
    expect(boundsOf([])).toBeNull();
    expect(toMapRoute(stops).stops.map((s) => s.kind)).toEqual(['start', 'stop', 'end']);
  });
});

describe('route draft store', () => {
  it('adds, reorders and removes stops', () => {
    const st = useRouteDraft.getState();
    st.start(emptyDraft());
    st.addStop({ name: 'A', stopType: 'waypoint', placeId: null, lng: 1, lat: 1, note: '' });
    st.addStop({ name: 'B', stopType: 'overnight', placeId: null, lng: 2, lat: 2, note: '' });
    const [a] = useRouteDraft.getState().draft.stops;
    useRouteDraft.getState().moveStop(a?.key ?? '', 1);
    expect(useRouteDraft.getState().draft.stops.map((s) => s.name)).toEqual(['B', 'A']);
    useRouteDraft.getState().moveStop(a?.key ?? '', 1); // already last: no change
    expect(useRouteDraft.getState().draft.stops.map((s) => s.name)).toEqual(['B', 'A']);
    useRouteDraft.getState().removeStop(a?.key ?? '');
    expect(useRouteDraft.getState().draft.stops.map((s) => s.name)).toEqual(['B']);
  });
});
