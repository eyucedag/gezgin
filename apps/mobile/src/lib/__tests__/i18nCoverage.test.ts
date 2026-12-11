import { INTERESTS, LANGUAGE_CODES, SKILLS, TRAVEL_STYLES } from '@gezgin/shared';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import en from '../../locales/en/translation.json';
import tr from '../../locales/tr/translation.json';

type Tree = { [k: string]: string | Tree };
const resolve = (key: string): unknown =>
  key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Tree)[part] : undefined), tr);

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === '__tests__' ? [] : walk(p);
    return /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

const literalKeys = (files: string[]) =>
  new Set(
    files.flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/['"`]((?:errors|validation|auth|profile|settings|common|tabs|legal|notifications|config|chat|map|place|filters|verification)\.[A-Za-z_.]+)['"`]/g)].map(
        (m) => m[1] as string,
      ),
    ),
  );

describe('Turkish translations', () => {
  it('cover every literal key used in app code and shared schemas', () => {
    const files = [...walk(join(__dirname, '..', '..')), join(__dirname, '../../../../../packages/shared/src/schemas.ts')];
    const missing = [...literalKeys(files)].filter((k) => typeof resolve(k) !== 'string');
    expect(missing).toEqual([]);
  });

  it('cover every enum label', () => {
    const keys = [
      ...TRAVEL_STYLES.map((v) => `travelStyles.${v}`),
      ...INTERESTS.map((v) => `interests.${v}`),
      ...LANGUAGE_CODES.map((v) => `languages.${v}`),
      ...SKILLS.map((v) => `skills.${v}`),
      ...(['terms', 'privacy_notice', 'cross_border_transfer'] as const).flatMap((d) => [`legal.${d}.title`, `legal.${d}.body`]),
    ];
    expect(keys.filter((k) => typeof resolve(k) !== 'string')).toEqual([]);
  });
});

const flatten = (node: Tree, prefix = ''): [string, string][] =>
  Object.entries(node).flatMap(([k, v]) => (typeof v === 'string' ? [[prefix + k, v] as [string, string]] : flatten(v, `${prefix}${k}.`)));
const placeholders = (s: string) => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]);

describe('English translations', () => {
  const trMap = new Map(flatten(tr as Tree));
  const enMap = new Map(flatten(en as Tree));
  // English may split a key into i18next plural forms (key_one / key_other).
  const enForms = (key: string) => (enMap.has(key) ? [enMap.get(key) as string] : [`${key}_one`, `${key}_other`].map((k) => enMap.get(k)));

  it('have every Turkish key and no extra keys', () => {
    expect([...trMap.keys()].filter((k) => enForms(k).some((v) => typeof v !== 'string'))).toEqual([]);
    const base = (k: string) => k.replace(/_(one|other)$/, '');
    expect([...enMap.keys()].filter((k) => !trMap.has(k) && !trMap.has(base(k)))).toEqual([]);
  });

  it('use the same placeholders as Turkish', () => {
    const mismatched = [...trMap].filter(([k, v]) => {
      const want = [...new Set(placeholders(v))].sort().join();
      const got = [...new Set(enForms(k).flatMap((s) => placeholders(s ?? '')))].filter((p) => p !== 'count' || v.includes('{{count}}'));
      return [...new Set(got)].sort().join() !== want;
    });
    expect(mismatched.map(([k]) => k)).toEqual([]);
  });

  it('mark legal texts as an informational translation of the binding Turkish text', () => {
    for (const d of ['terms', 'privacy_notice', 'cross_border_transfer'] as const) {
      expect(en.legal[d].body.startsWith('This English translation is provided for information only.')).toBe(true);
    }
  });
});
