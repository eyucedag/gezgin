import { ATTRIBUTE_DEFS, CATEGORY_DEFS, SOURCE_KINDS, SUBCATEGORY_DEFS, subcategoryBySlug } from '@gezgin/shared';
import tr from '../../../locales/tr/translation.json';
import { parseMapEvent } from '../../map/bridge';
import { buildMarkerImages } from '../../map/markers';
import { MARKER_ICON_SVG } from '../../map/markerIcons.generated';
import { CATALOG_ICONS } from '../categoryIcons';
import { applyFilters } from '../filterStore';
import { distanceMeters, formatDistance, quantizeBbox } from '../geo';

const pts = [
  { id: '1', lng: 0, lat: 0, c: 'accommodation', s: 'campsite' },
  { id: '2', lng: 0, lat: 0, c: 'accommodation', s: 'lodging' },
  { id: '3', lng: 0, lat: 0, c: 'travel_needs', s: 'water' },
  { id: '4', lng: 0, lat: 0, c: 'nature', s: 'summit' },
];
const catOf = (s: string) => subcategoryBySlug(s)?.category;

describe('applyFilters', () => {
  it('shows nothing until a category is chosen', () => {
    expect(applyFilters(pts, [], [], catOf)).toHaveLength(0);
  });
  it('traveler discoveries alone show all approved traveler places', () => {
    const withTraveler = pts.map((p, i) => ({ ...p, t: i === 3 }));
    expect(applyFilters(withTraveler, [], [], catOf, true).map((p) => p.id)).toEqual(['4']);
    expect(applyFilters(withTraveler, ['accommodation'], [], catOf, true)).toEqual([]);
  });
  it('keeps only selected categories', () => {
    expect(applyFilters(pts, ['accommodation', 'nature'], [], catOf).map((p) => p.id)).toEqual(['1', '2', '4']);
  });
  it('narrows a category to its selected subcategories, leaving other categories whole', () => {
    expect(applyFilters(pts, ['accommodation', 'nature'], ['campsite'], catOf).map((p) => p.id)).toEqual(['1', '4']);
  });
});

describe('geo', () => {
  it('computes distances', () => {
    // İstanbul (Sultanahmet) → Ankara (Kızılay) ≈ 350 km
    const d = distanceMeters({ lat: 41.0054, lng: 28.9768 }, { lat: 39.9208, lng: 32.8541 });
    expect(d / 1000).toBeGreaterThan(340);
    expect(d / 1000).toBeLessThan(360);
  });
  it('formats distances in Turkish', () => {
    expect(formatDistance(437)).toBe('440 m');
    expect(formatDistance(2345)).toBe('2,3 km');
    expect(formatDistance(23456)).toBe('23 km');
  });
  it('quantizes the viewport so small pans reuse the cache', () => {
    const a = quantizeBbox([29.0, 41.0, 29.1, 41.1], 12);
    const b = quantizeBbox([29.001, 41.001, 29.101, 41.101], 12.3);
    expect(a).toEqual(b);
    expect(a[0]).toBeLessThanOrEqual(29.0 - 0.025);
    expect(a[3]).toBeGreaterThanOrEqual(41.1 + 0.025);
  });
});

describe('catalog presentation', () => {
  const activeSubs = SUBCATEGORY_DEFS.filter((s) => s.active);
  it('every catalog icon exists for markers and for UI', () => {
    const icons = [...CATEGORY_DEFS.map((c) => c.icon), ...SUBCATEGORY_DEFS.map((s) => s.icon)];
    expect(icons.filter((i) => !MARKER_ICON_SVG[i])).toEqual([]);
    expect(icons.filter((i) => !CATALOG_ICONS[i])).toEqual([]);
  });
  it('builds one marker per active subcategory of an active category', () => {
    const markers = buildMarkerImages();
    const activeCats = new Set<string>(CATEGORY_DEFS.filter((c) => c.active).map((c) => c.slug));
    expect(markers.map((m) => m.id).sort()).toEqual(activeSubs.filter((s) => activeCats.has(s.category)).map((s) => `gz-${s.slug}`).sort());
    expect(markers.every((m) => m.svg.startsWith('<svg') && !m.svg.includes('<script'))).toBe(true);
  });
  it('has Turkish labels for categories, subcategories, attributes and source kinds', () => {
    const t = tr as unknown as Record<string, Record<string, unknown>>;
    expect(CATEGORY_DEFS.filter((c) => typeof t.categories?.[c.slug] !== 'string').map((c) => c.slug)).toEqual([]);
    expect(SUBCATEGORY_DEFS.filter((s) => typeof t.subcategories?.[s.slug] !== 'string').map((s) => s.slug)).toEqual([]);
    expect(SOURCE_KINDS.filter((k) => typeof t.sourceKinds?.[k] !== 'string')).toEqual([]);
    for (const a of ATTRIBUTE_DEFS) {
      const entry = t.attributes?.[a.key] as { label?: string; options?: Record<string, string> } | undefined;
      expect(typeof entry?.label).toBe('string');
      const opts = a.type === 'boolean' ? ['true', 'false'] : (a.options ?? []);
      expect(opts.filter((o) => typeof entry?.options?.[o] !== 'string')).toEqual([]);
    }
  });
});

describe('map events for places', () => {
  it('accepts place presses with uuids only', () => {
    expect(parseMapEvent('{"type":"placePress","id":"8f14e45f-ceea-4e7b-9b8a-1f2e3d4c5b6a"}')?.type).toBe('placePress');
    expect(parseMapEvent('{"type":"placePress","id":"1 or 1=1"}')).toBeNull();
  });
  it('validates long-press coordinates and camera bounds', () => {
    expect(parseMapEvent('{"type":"longPress","lngLat":[29,41]}')?.type).toBe('longPress');
    expect(parseMapEvent('{"type":"longPress","lngLat":[999,41]}')).toBeNull();
    expect(parseMapEvent('{"type":"camera","center":[29,41],"zoom":10,"bounds":[28,40,30,42]}')?.type).toBe('camera');
    expect(parseMapEvent('{"type":"camera","center":[29,41],"zoom":10}')).toBeNull();
  });
});
