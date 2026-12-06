/**
 * Interim map renderer (decision 2026-12-01): MapLibre GL JS inside a WebView so the app keeps
 * running in Expo Go. Style URLs and GeoJSON layers use the MapLibre style spec, so they carry
 * over unchanged when we switch to native MapLibre (offline maps, Phase 3).
 *
 * Tiles: OpenFreeMap public instance — free, commercial use allowed, no API key, attribution
 * required (https://openfreemap.org, ToS checked 2026-12-01). Never use tile.openstreetmap.org.
 */
/** The map keeps the light style in dark mode too (project owner decision, 2026-12-01). */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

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

/**
 * Optional base layers (owner decision, part 9: free, no key, low resolution is fine).
 * - Satellite: EOX "Sentinel-2 cloudless 2016" (CC BY 4.0; the 2018+ layers are non-commercial, so not used).
 *   Terms page could not be opened from the build environment; re-check before store release.
 * - Terrain: AWS Open Data "Terrain Tiles" (Terrarium PNG, attribution required), used for hillshade and contours.
 */
export const SATELLITE_LAYER = {
  /** Tried in order: the 2016 layer has been published under both ids (EOX's own code uses `<id>/default/g/{z}/{y}/{x}.jpg`). */
  candidates: [
    'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
    'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2016_3857/default/g/{z}/{y}/{x}.jpg',
  ],
  maxzoom: 14,
  attribution: 'Sentinel-2 cloudless 2016 – s2maps.eu, EOX IT Services GmbH (Copernicus Sentinel verisi değiştirilerek)',
} as const;
export const TERRAIN_LAYER = {
  tiles: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  maxzoom: 15,
  attribution: 'Yükselti: Terrain Tiles (AWS Open Data, Mapzen ve diğer kaynaklar)',
} as const;
/** Contour lines generated in the WebView from the terrain tiles (maplibre-contour, BSD-3-Clause). Pinned + SRI. */
export const CONTOUR_ASSET = {
  url: 'https://cdn.jsdelivr.net/npm/maplibre-contour@0.1.1/dist/index.min.js',
  integrity: 'sha384-f2gK0HoDkM64k6ZBnbv6ZuvMzDqPOwrfTaIU9iv2BN7CWHyyTQJkPC9AoRNuuV39',
} as const;
