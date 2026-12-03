import { distanceM, shouldSend } from '../api';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

describe('location sharing sends only while moving', () => {
  const at = (lng: number, lat: number, t: number) => ({ lng, lat, at: t });
  it('sends the first position', () => expect(shouldSend(null, at(29, 41, 0))).toBe(true));
  it('does not send while standing still', () => expect(shouldSend(at(29, 41, 0), at(29.0001, 41, 60_000))).toBe(false));
  it('sends after moving far enough', () => expect(shouldSend(at(29, 41, 0), at(29.001, 41, 20_000))).toBe(true));
  it('throttles fast updates', () => expect(shouldSend(at(29, 41, 0), at(29.01, 41, 5_000))).toBe(false));
  it('measures distance', () => expect(Math.round(distanceM({ lng: 0, lat: 0 }, { lng: 0, lat: 1 }) / 1000)).toBe(111));
});
