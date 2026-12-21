import { MAPLIBRE_ASSETS, MAX_ZOOM, MIN_ZOOM } from './config';
import { DENSITY_HEAT_COLORS, MARKER_IMAGE_PREFIX, TRAVELER_BADGE_COLOR, type MarkerImage } from './markers';
import { bootstrapScript } from './page/bootstrap';
import { commandsScript } from './page/commands';
import { eventsScript } from './page/events';
import { layersScript } from './page/layers';
import { offlineScript } from './page/offline';
import { stateScript } from './page/state';

export interface MapPageConfig {
  styleUrl: string;
  center: [number, number];
  zoom: number;
  background: string;
  userDotColor: string;
  pinColor: string;
  /** badge colour of today's picks */
  pickColor: string;
  /** ISO 639-1 code used for map labels (falls back to the local name). */
  language: string;
  /** Cluster bubble color. */
  clusterColor: string;
  markers: MarkerImage[];
  /** read style, tiles, glyphs and sprites from the offline package via the app (gzoff:// protocol) */
  offline?: boolean;
}

/** Serializes config for embedding in an HTML <script type="application/json"> block. */
export function serializeConfig(config: MapPageConfig): string {
  return JSON.stringify({ ...config, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM, markerPrefix: MARKER_IMAGE_PREFIX, travelerBadgeColor: TRAVELER_BADGE_COLOR, heatColors: DENSITY_HEAT_COLORS })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/**
 * Self-contained map page. No user content is interpolated into markup; config is passed as JSON,
 * place data arrives via commands and only ever becomes GeoJSON (never HTML).
 */
export function buildMapHtml(config: MapPageConfig): string {
  const { js, css } = MAPLIBRE_ASSETS;
  return `<!doctype html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${css.url}" integrity="${css.integrity}" crossorigin="anonymous">
<style>html,body,#map{margin:0;padding:0;width:100%;height:100%;background:${config.background};overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>
</head><body>
<div id="map"></div>
<script id="cfg" type="application/json">${serializeConfig(config)}</script>
<script src="${js.url}" integrity="${js.integrity}" crossorigin="anonymous"></script>
<script>
(function () {${bootstrapScript}${offlineScript}${stateScript}${layersScript}${eventsScript}${commandsScript}})();
</script>
</body></html>`;
}
