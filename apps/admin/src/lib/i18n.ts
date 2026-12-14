import appStrings from '../../../mobile/src/locales/tr/translation.json';
import webStrings from './strings.tr.json';

/**
 * Turkish UI strings. Category/subcategory/attribute/source labels come from the mobile app's
 * translation file so both stay identical; web-only strings live in strings.tr.json.
 */
type Tree = { [k: string]: string | Tree };
const merged: Tree = { ...(appStrings as unknown as Tree), web: webStrings as unknown as Tree };

export function t(key: string, vars: Record<string, string | number> = {}): string {
  const value = key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Tree)[part] : undefined), merged);
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(vars[name] ?? ''));
}

export const dateTime = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
// Dot decimals, no grouping: coordinates are copied into map apps as "lat lng" separated by one space.
export const coord = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5, useGrouping: false });
