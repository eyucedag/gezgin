import { initialMapSelection as init, mapSelectionReducer as r } from '../useMapSelection';

const friend = { lng: 1, lat: 2, label: 'Ali', username: 'ali', avatarUrl: null };

describe('map selection: one card at a time', () => {
  it('each press replaces the previous card', () => {
    let s = r(init, { type: 'placePress', id: 'p1', guest: false });
    expect(s.selection).toEqual({ kind: 'place', id: 'p1' });
    s = r(s, { type: 'friendPress', friend });
    expect(s.selection.kind).toBe('friend');
    s = r(s, { type: 'emergencyPress', id: 'e1' });
    expect(s.selection).toEqual({ kind: 'emergency', id: 'e1' });
  });
  it('guests get the sign-in prompt instead of a place card', () => {
    const s = r(init, { type: 'placePress', id: 'p1', guest: true });
    expect(s.selection.kind).toBe('none');
    expect(s.guestHint).toBe(true);
  });
  it('picking closes cards; focus ends picking and opens the place', () => {
    let s = r(r(init, { type: 'placePress', id: 'p1', guest: false }), { type: 'startPicking' });
    expect(s).toMatchObject({ picking: true, selection: { kind: 'none' } });
    s = r(s, { type: 'focus', placeId: 'p2' });
    expect(s).toMatchObject({ picking: false, selection: { kind: 'place', id: 'p2' } });
  });
  it('closing the emergency layer only closes an emergency card', () => {
    const s = r(init, { type: 'placePress', id: 'p1', guest: false });
    expect(r(s, { type: 'closeEmergency' })).toBe(s);
  });
});
