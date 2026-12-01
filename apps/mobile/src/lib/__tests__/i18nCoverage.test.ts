import { INTERESTS, LANGUAGE_CODES, TRAVEL_STYLES } from '@gezgin/shared';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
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
      [...readFileSync(f, 'utf8').matchAll(/['"`]((?:errors|validation|auth|profile|settings|common|tabs|legal|notifications|config|comingSoon|map|place|filters|verification)\.[A-Za-z_.]+)['"`]/g)].map(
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
      ...(['routes', 'explore', 'messages', 'notifications'] as const).flatMap((s) => [`comingSoon.${s}.title`, `comingSoon.${s}.body`]),
      ...(['terms', 'privacy_notice', 'cross_border_transfer'] as const).flatMap((d) => [`legal.${d}.title`, `legal.${d}.body`]),
    ];
    expect(keys.filter((k) => typeof resolve(k) !== 'string')).toEqual([]);
  });
});
