import { parseAmount, summarize } from '../budget';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

describe('budget', () => {
  it('parses Turkish and plain amounts', () => {
    expect(parseAmount('1.250,50')).toBe(1250.5);
    expect(parseAmount('1250.5')).toBe(1250.5);
    expect(parseAmount('1.250')).toBe(1250);
    expect(parseAmount('₺ 300')).toBe(300);
    expect(parseAmount('12,345')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });

  it('reads English amounts', () => {
    expect(parseAmount('1,250.50', 'en')).toBe(1250.5);
    expect(parseAmount('1250.5', 'en')).toBe(1250.5);
    expect(parseAmount('12,5', 'en')).toBe(12.5);
    expect(parseAmount('1,25', 'en')).toBe(1.25);
    expect(parseAmount('12.345', 'en')).toBeNull();
  });

  it('sums by category and per person', () => {
    const s = summarize(
      [
        { id: '1', category: 'food', title: 'Market', amount: 300, stop_name: null },
        { id: '2', category: 'accommodation', title: 'Kamp', amount: 600, stop_name: 'Kabak' },
      ],
      3,
    );
    expect(s.total).toBe(900);
    expect(s.perPerson).toBe(300);
    expect(s.byCategory.map((c) => c.category)).toEqual(['accommodation', 'food']);
  });
});
