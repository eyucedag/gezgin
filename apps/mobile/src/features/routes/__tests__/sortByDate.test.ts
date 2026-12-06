import { daysFromRange, sortRoutesByDate } from '../sortByDate';

const r = (id: string, s: string | null, e: string | null, u = '2026-01-01') => ({ id, starts_on: s, ends_on: e, updated_at: u });

describe('sortRoutesByDate', () => {
  const today = '2026-12-06';
  it('measures distance to the range', () => {
    expect(daysFromRange(r('a', '2026-12-01', '2026-12-10'), today)).toBe(0);
    expect(daysFromRange(r('a', '2026-12-09', null), today)).toBe(3);
    expect(daysFromRange(r('a', '2026-11-01', '2026-12-01'), today)).toBe(5);
    expect(daysFromRange(r('a', null, null), today)).toBeNull();
  });
  it('puts the closest dates first and undated last', () => {
    const list = [r('none', null, null, '2026-12-05'), r('far', '2027-05-01', null), r('past', '2026-11-30', '2026-12-02'), r('now', '2026-12-05', '2026-12-07'), r('none2', null, null, '2026-12-06')];
    expect(sortRoutesByDate(list, today).map((x) => x.id)).toEqual(['now', 'past', 'far', 'none2', 'none']);
  });
});
