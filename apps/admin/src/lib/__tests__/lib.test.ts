import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { match } from '../router';

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === '__tests__' ? [] : walk(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });

describe('admin i18n', () => {
  it('interpolates variables', () => {
    expect(t('admin.possibleDuplicates', { count: 2 })).toBe('2 olası mükerrer');
  });
  it('every literal key used in the admin site resolves', () => {
    const src = walk(join(__dirname, '..', '..'));
    const keys = new Set(
      src.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bt\('([a-zA-Z_.]+)'/g)].map((m) => m[1] as string)),
    );
    expect([...keys].filter((k) => t(k) === k)).toEqual([]);
  });
  it('every quoted web.* key (also inside conditions) resolves', () => {
    const src = walk(join(__dirname, '..', '..'));
    const keys = new Set(src.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/'(web\.[a-zA-Z_.]+[a-zA-Z_])'/g)].map((m) => m[1] as string)));
    expect(keys.size).toBeGreaterThan(50);
    expect([...keys].filter((k) => t(k) === k)).toEqual([]);
  });
});

describe('hash router', () => {
  it('matches params', () => {
    expect(match('/submission/:id', '/submission/abc')).toEqual({ id: 'abc' });
    expect(match('/submission/:id', '/photos')).toBeNull();
  });
});
