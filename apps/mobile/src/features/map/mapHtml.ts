import { MAPLIBRE_ASSETS, MAX_ZOOM, MIN_ZOOM } from './config';

export interface MapPageConfig {
  styleUrl: string;
  center: [number, number];
  zoom: number;
  background: string;
  userDotColor: string;
  /** ISO 639-1 code used for map labels (falls back to the local name). */
  language: string;
}

/** Serializes config for embedding in an HTML <script type="application/json"> block. */
export function serializeConfig(config: MapPageConfig): string {
  return JSON.stringify({ ...config, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/**
 * Self-contained map page. No user content is interpolated into markup; config is passed as JSON.
 */
export function buildMapHtml(config: MapPageConfig): string {
  const { js, css } = MAPLIBRE_ASSETS;
  return `<!doctype html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${css.url}" integrity="${css.integrity}" crossorigin="anonymous">
<style>html,body,#map{margin:0;padding:0;width:100%;height:100%;background:${config.background};overflow:hidden}</style>
</head><body>
<div id="map"></div>
<script id="cfg" type="application/json">${serializeConfig(config)}</script>
<script src="${js.url}" integrity="${js.integrity}" crossorigin="anonymous"></script>
<script>
(function () {
  var post = function (m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  window.onerror = function (msg) { post({ type: 'error', code: 'runtime', message: String(msg).slice(0, 200) }); };
  if (typeof maplibregl === 'undefined') { post({ type: 'error', code: 'library', message: 'maplibre failed to load' }); return; }
  var cfg = JSON.parse(document.getElementById('cfg').textContent);
  var empty = { type: 'FeatureCollection', features: [] };
  var userData = empty;
  var map = new maplibregl.Map({
    container: 'map', style: cfg.styleUrl, center: cfg.center, zoom: cfg.zoom,
    minZoom: cfg.minZoom, maxZoom: cfg.maxZoom, maxPitch: 0, dragRotate: false, pitchWithRotate: false,
    attributionControl: { compact: true }
  });
  map.touchZoomRotate.disableRotation();
  var styleReady = false;
  function addUserLayers() {
    if (map.getSource('user')) return;
    map.addSource('user', { type: 'geojson', data: userData });
    map.addLayer({ id: 'user-dot', type: 'circle', source: 'user', paint: {
      'circle-radius': 7, 'circle-color': cfg.userDotColor, 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
  }
  // Prefer Turkish names, then the local name (styles default to English).
  function localizeLabels() {
    var layers = map.getStyle().layers || [];
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      if (l.type !== 'symbol' || !l.layout || !l.layout['text-field']) continue;
      if (JSON.stringify(l.layout['text-field']).indexOf('name') === -1) continue;
      map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:' + cfg.language], ['get', 'name'], ['get', 'name:latin']]);
    }
  }
  map.on('style.load', function () { styleReady = true; localizeLabels(); addUserLayers(); });
  map.once('load', function () { post({ type: 'ready' }); });
  map.on('moveend', function () { var c = map.getCenter(); post({ type: 'camera', center: [c.lng, c.lat], zoom: map.getZoom() }); });
  map.on('error', function (e) {
    var m = e && e.error && e.error.message ? String(e.error.message) : 'map error';
    post({ type: 'error', code: styleReady ? 'runtime' : 'style', message: m.slice(0, 200) });
  });
  window.__gezgin = { handle: function (cmd) {
    switch (cmd.type) {
      case 'flyTo': map.flyTo({ center: cmd.center, zoom: cmd.zoom, essential: true }); break;
      case 'zoomBy': map.easeTo({ zoom: map.getZoom() + cmd.delta, duration: 200 }); break;
      case 'setStyle': styleReady = false; map.setStyle(cmd.styleUrl); break;
      case 'setUserLocation':
        userData = cmd.location ? { type: 'FeatureCollection', features: [{ type: 'Feature',
          properties: { accuracy: cmd.location.accuracy }, geometry: { type: 'Point', coordinates: [cmd.location.lng, cmd.location.lat] } }] } : empty;
        if (map.getSource('user')) map.getSource('user').setData(userData);
        break;
    }
  } };
})();
</script>
</body></html>`;
}
