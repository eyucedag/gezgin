import { categoryColors } from '@gezgin/design-tokens';
import { SUBCATEGORY_DEFS } from '@gezgin/shared';
import { MARKER_ICON_SVG } from './markerIcons.generated';

/** Prefix keeps our marker images apart from the base style's sprite (it also has e.g. "museum", "water"). */
export const MARKER_IMAGE_PREFIX = 'gz-';

export interface MarkerImage {
  /** Image id used by the map layer: MARKER_IMAGE_PREFIX + subcategory slug. */
  id: string;
  svg: string;
}

const fallbackColor = '#5B6662';

/** "Gezgin Keşifleri" badge (design system: travelerDiscovery). */
export const TRAVELER_BADGE_COLOR = categoryColors.travelerDiscovery.base;

export function categoryColor(category: string): string {
  return (categoryColors as Record<string, { base: string }>)[category]?.base ?? fallbackColor;
}

/** 64×64 marker (drawn at pixelRatio 2 → 32 pt): category color disc, white ring, white subcategory icon. */
export function buildMarkerSvg(color: string, iconSvg: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">` +
    `<circle cx="32" cy="32" r="27" fill="${color}" stroke="#FFFFFF" stroke-width="4"/>` +
    `<g transform="translate(17 17) scale(1.25)" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</g>` +
    `</svg>`
  );
}

/** One marker per subcategory (also hidden ones, so an older place never loses its icon). Color = category (accessibility: the icon carries the meaning too). */
export function buildMarkerImages(): MarkerImage[] {
  return SUBCATEGORY_DEFS.map((s) => ({
    id: `${MARKER_IMAGE_PREFIX}${s.slug}`,
    svg: buildMarkerSvg(categoryColor(s.category), MARKER_ICON_SVG[s.icon] ?? MARKER_ICON_SVG['map-pin'] ?? ''),
  }));
}

/** Density (heat) layer ramp on the zoomed-out map, low → high: lightest green to darkest green (no warm colours). Same in light and dark. */
export const DENSITY_HEAT_COLORS = ['rgba(176,222,160,0.6)', 'rgba(106,184,112,0.75)', 'rgba(46,125,82,0.88)', 'rgba(14,66,42,0.96)'] as const;
