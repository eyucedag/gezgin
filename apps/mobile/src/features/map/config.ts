import type { ColorScheme } from '@gezgin/design-tokens';

/**
 * Interim map renderer (decision 2026-12-01): MapLibre GL JS inside a WebView so the app keeps
 * running in Expo Go. Style URLs and GeoJSON layers use the MapLibre style spec, so they carry
 * over unchanged when we switch to native MapLibre (offline maps, Phase 3).
 *
 * Tiles: OpenFreeMap public instance — free, commercial use allowed, no API key, attribution
 * required (https://openfreemap.org, ToS checked 2026-12-01). Never use tile.openstreetmap.org.
 */
export const MAP_STYLE_URLS: Record<ColorScheme, string> = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};

/** MapLibre GL JS UMD build (worker inlined). Pinned + Subresource Integrity: a modified file will not run. */
export const MAPLIBRE_ASSETS = {
  version: '5.24.1',
  js: {
    url: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.js',
    integrity: 'sha384-nXMl9YiLoSG5KBPTFgvxVuIqQQcqIvo0bFrvoEaGJC6r7IibIzF1S36Zbf/sKBtL',
  },
  css: {
    url: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.css',
    integrity: 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK',
  },
} as const;

/** Identifies the app to tile servers (OpenFreeMap asks apps to send a unique User-Agent). */
export const MAP_USER_AGENT_SUFFIX = 'Gezgin/0.1 (+https://github.com/eyucedag/gezgin)';

/** Whole of Türkiye. */
export const DEFAULT_CAMERA = { center: [35.24, 38.96] as [number, number], zoom: 4.6 };
export const LOCATE_ZOOM = 13;
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 18;
