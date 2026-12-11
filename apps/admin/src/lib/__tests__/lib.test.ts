import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { groupClientErrors, type ClientErrorRow } from '../clientErrors';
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

describe('client error groups', () => {
  const row = (over: Partial<ClientErrorRow>): ClientErrorRow => ({
    id: 1, created_at: '2026-12-11T10:00:00Z', source: 'global', fatal: false, message: 'boom', stack: null, screen: '/settings',
    app_version: '1.0.0', update_id: null, platform: 'ios', os_version: '18.1', device_model: 'iPhone 15', ...over,
  });

  it('groups the same error on the same screen, newest first', () => {
    const groups = groupClientErrors([
      row({ id: 1, created_at: '2026-12-11T10:00:00Z', fatal: true }),
      row({ id: 2, created_at: '2026-12-11T12:00:00Z', platform: 'android', os_version: '14', stack: 'at X' }),
      row({ id: 3, created_at: '2026-12-11T09:00:00Z', screen: '/map' }),
      row({ id: 4, created_at: '2026-12-11T13:00:00Z', message: 'other' }),
    ]);
    expect(groups.map((g) => [g.message, g.screen, g.count])).toEqual([
      ['other', '/settings', 1],
      ['boom', '/settings', 2],
      ['boom', '/map', 1],
    ]);
    const boom = groups[1]!;
    expect(boom.fatal).toBe(1);
    expect(boom.firstSeen).toBe('2026-12-11T10:00:00Z');
    expect(boom.latest.stack).toBe('at X');
    expect(boom.platforms).toEqual(['ios 18.1', 'android 14']);
  });
});
