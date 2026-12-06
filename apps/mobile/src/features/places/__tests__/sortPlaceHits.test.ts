import { sortPlaceHits, type PlaceHit } from '../interactions';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

const h = (id: string, distance_m: number | null, rating_avg: number | null, rating_count: number): PlaceHit => ({
  id, name: id, category: 'nature', subcategory: 'waterfall', lng: 0, lat: 0, distance_m, rating_avg, rating_count, thumbUrl: null,
});

describe('sortPlaceHits', () => {
  const list = [h('a', 900, 4.0, 3), h('b', 100, null, 0), h('c', 500, 4.8, 1), h('d', null, 4.0, 10)];
  it('keeps server order for relevance', () => {
    expect(sortPlaceHits(list, 'relevance').map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('sorts by distance, unknown last', () => {
    expect(sortPlaceHits(list, 'distance').map((x) => x.id)).toEqual(['b', 'c', 'a', 'd']);
  });
  it('sorts by rating, more reviews break ties, unrated last', () => {
    expect(sortPlaceHits(list, 'rating').map((x) => x.id)).toEqual(['c', 'd', 'a', 'b']);
  });
  it('sorts by review count', () => {
    expect(sortPlaceHits(list, 'reviews').map((x) => x.id)).toEqual(['d', 'a', 'c', 'b']);
  });
});
