import { categoryColors } from '@gezgin/design-tokens';
import { EMERGENCY_KINDS, EMERGENCY_KIND_ICONS, SUBCATEGORY_DEFS, type EmergencyKind } from '@gezgin/shared';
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

/** Density (heat) layer ramp on the zoomed-out map, low → high: pale teal, brand green, amber, deep orange. Same in light and dark. */
/** Emergency point colours (same as the earlier letter discs). */
export const EMERGENCY_COLORS: Record<EmergencyKind, string> = {
  hospital: '#C62828',
  health_center: '#AD1457',
  pharmacy: '#2E7D32',
  police: '#1565C0',
  gendarmerie: '#33691E',
  fire_station: '#E65100',
  afad: '#6A1B9A',
};
export const EMERGENCY_IMAGE_PREFIX = 'em-';

/** One marker per emergency kind: kind colour disc with its universal-style icon. */
export function buildEmergencyImages(): MarkerImage[] {
  return EMERGENCY_KINDS.map((k) => ({
    id: `${MARKER_IMAGE_PREFIX}${EMERGENCY_IMAGE_PREFIX}${k}`,
    svg: buildMarkerSvg(EMERGENCY_COLORS[k], MARKER_ICON_SVG[EMERGENCY_KIND_ICONS[k]] ?? ''),
  }));
}

export const DENSITY_HEAT_COLORS = ['rgba(120,190,170,0.55)', 'rgba(47,122,79,0.75)', 'rgba(230,160,40,0.85)', 'rgba(200,70,30,0.95)'] as const;
