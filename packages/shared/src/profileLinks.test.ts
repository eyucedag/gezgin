import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROFILE_LINK_KINDS, isValidProfileLink, profileLinksSchema } from './profileLinks';

describe('profile links', () => {
  it('accepts platform links on their own host and any https website', () => {
    expect(isValidProfileLink('instagram', 'https://www.instagram.com/ayse')).toBe(true);
    expect(isValidProfileLink('website', 'https://ayse.example/blog')).toBe(true);
    expect(isValidProfileLink('x', 'https://twitter.com/ayse')).toBe(true);
  });
  it('rejects other hosts, http and overly long links', () => {
    expect(isValidProfileLink('instagram', 'https://evil.example/instagram.com/')).toBe(false);
    expect(isValidProfileLink('website', 'http://ayse.example')).toBe(false);
    expect(isValidProfileLink('website', `https://a.example/${'x'.repeat(200)}`)).toBe(false);
  });
  it('allows at most five links', () => {
    const one = { kind: 'website', url: 'https://a.example' };
    expect(profileLinksSchema.safeParse(Array(5).fill(one)).success).toBe(true);
    expect(profileLinksSchema.safeParse(Array(6).fill(one)).success).toBe(false);
  });
  it('kinds match the SQL check', () => {
    const sql = readFileSync(join(__dirname, '../../../supabase/migrations/20261203000040_profile_links_verification.sql'), 'utf8');
    const m = sql.match(/not in \(('website'[^)]*)\)/);
    expect([...(m?.[1] ?? '').matchAll(/'([a-z]+)'/g)].map((x) => x[1])).toEqual([...PROFILE_LINK_KINDS]);
  });
});
