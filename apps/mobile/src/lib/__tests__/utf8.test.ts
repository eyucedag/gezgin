import { utf8Decode, utf8Encode } from '../utf8';

describe('utf8', () => {
  it.each(['', 'gezgin', 'Çağrı Şükrü İğdır ılık ÖÜ', 'Kamp ⛺ ve 🏔️ zirve', '中文'])('round-trips %s', (s) => {
    expect(utf8Decode(utf8Encode(s))).toBe(s);
  });
  it('matches the standard encoding', () => {
    expect(Array.from(utf8Encode('ğ€😀'))).toEqual(Array.from(new TextEncoder().encode('ğ€😀')));
  });
});
