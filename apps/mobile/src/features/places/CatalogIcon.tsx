import { createElement } from 'react';
import { EMERGENCY_KIND_ICONS, type EmergencyKind } from '@gezgin/shared';
import { CATALOG_ICONS, iconForCategory, iconForSubcategory } from './categoryIcons';

/** Renders the Lucide icon of a category or subcategory (stable component; no per-render component creation). */
export function CatalogIcon({ category, subcategory, size, color }: { category?: string; subcategory?: string; size: number; color: string }) {
  const icon = subcategory ? iconForSubcategory(subcategory) : iconForCategory(category ?? '');
  return createElement(icon, { size, color });
}

/** Icon of an emergency kind (same as its map marker). */
export function EmergencyKindIcon({ kind, size, color }: { kind: EmergencyKind; size: number; color: string }) {
  const icon = CATALOG_ICONS[EMERGENCY_KIND_ICONS[kind]] ?? iconForCategory('');
  return createElement(icon, { size, color });
}
