import { useMapFocus } from '../../map/focusStore';
import { reviewSchema } from '../interactions';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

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
