import { useMapFocus } from '../../map/focusStore';
import { regionHitSchema, regionZoom, reviewSchema } from '../interactions';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

describe('regionZoom', () => {
  it('fits the Photon extent ([west, north, east, south])', () => {
    expect(regionZoom({ extent: [29.5, 36.4, 29.8, 36.1], kind: 'town' })).toBe(10);
    expect(regionZoom({ extent: [26, 42, 45, 36], kind: 'country' })).toBe(4);
  });
  it('falls back to the place kind', () => {
    expect(regionZoom({ extent: null, kind: 'city' })).toBe(10);
    expect(regionZoom({ extent: null, kind: null })).toBe(13);
  });
});

describe('geocode response validation', () => {
  it('accepts a proxied region and rejects out-of-range coordinates', () => {
    const ok = { name: 'Kaş', kind: 'town', context: 'Antalya, Türkiye', lng: 29.64, lat: 36.2, extent: null };
    expect(regionHitSchema.parse(ok)).toEqual(ok);
    expect(regionHitSchema.safeParse({ ...ok, lat: 120 }).success).toBe(false);
    expect(regionHitSchema.safeParse({ ...ok, name: '' }).success).toBe(false);
  });
});

describe('reviewSchema', () => {
  it('requires 1–5 stars and trims the text', () => {
    expect(reviewSchema.parse({ rating: 4, body: '  Güzel  ' })).toEqual({ rating: 4, body: 'Güzel' });
    expect(reviewSchema.safeParse({ rating: 0, body: '' }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 3.5, body: '' }).success).toBe(false);
  });
});

describe('map focus store', () => {
  it('hands a pending focus out exactly once', () => {
    useMapFocus.getState().focus({ center: [30, 36], zoom: 15, placeId: 'p1' });
    expect(useMapFocus.getState().take()).toEqual({ center: [30, 36], zoom: 15, placeId: 'p1' });
    expect(useMapFocus.getState().take()).toBeNull();
  });
});
