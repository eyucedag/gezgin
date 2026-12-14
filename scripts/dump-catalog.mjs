// Dumps the catalog (slugs + Turkish labels) as JSON for the places Excel template tools.
import { readFileSync } from 'node:fs';
import { SUBCATEGORY_DEFS, ATTRIBUTE_DEFS, SOURCE_KINDS, OFFICIAL_SOURCE_KINDS, CATEGORY_DEFS } from '../packages/shared/src/catalog.ts';
const tr = JSON.parse(readFileSync(new URL('../apps/mobile/src/locales/tr/translation.json', import.meta.url), 'utf8'));
const lab = (o) => (typeof o === 'string' ? o : o?.label ?? o?.name ?? '');
console.log(JSON.stringify({
  categories: CATEGORY_DEFS.filter((c) => c.active).map((c) => ({ slug: c.slug, label: lab(tr.categories?.[c.slug]) })),
  subcategories: SUBCATEGORY_DEFS.filter((s) => s.active).map((s) => ({ slug: s.slug, category: s.category, label: lab(tr.subcategories?.[s.slug]) })),
  attributes: ATTRIBUTE_DEFS.map((a) => ({ ...a, label: tr.attributes?.[a.key]?.label ?? a.key, optionLabels: tr.attributes?.[a.key]?.options ?? {} })),
  sourceKinds: SOURCE_KINDS.map((k) => ({ slug: k, label: lab(tr.sourceKinds?.[k]), official: OFFICIAL_SOURCE_KINDS.includes(k) })),
}, null, 1));
