import { createElement } from 'react';
import { iconForCategory, iconForSubcategory } from './categoryIcons';

/** Renders the Lucide icon of a category or subcategory (stable component; no per-render component creation). */
export function CatalogIcon({ category, subcategory, size, color }: { category?: string; subcategory?: string; size: number; color: string }) {
  const icon = subcategory ? iconForSubcategory(subcategory) : iconForCategory(category ?? '');
  return createElement(icon, { size, color });
}

