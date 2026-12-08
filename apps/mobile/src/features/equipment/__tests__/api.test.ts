import { daysUntil, fromIso, toIso } from '../api';

describe('equipment dates', () => {
  it('converts between the field and the database format', () => {
    expect(toIso('05.03.2027')).toBe('2027-03-05');
    expect(toIso('')).toBeNull();
    expect(fromIso('2027-03-05')).toBe('05.03.2027');
    expect(fromIso(null)).toBe('');
  });
  it('counts days to the next maintenance', () => {
    const today = new Date(2026, 11, 8, 15);
    expect(daysUntil('2026-12-08', today)).toBe(0);
    expect(daysUntil('2026-12-15', today)).toBe(7);
    expect(daysUntil('2026-12-01', today)).toBe(-7);
    expect(daysUntil(null, today)).toBeNull();
  });
});
