import { MAPLIBRE_ASSETS, MAX_ZOOM, MIN_ZOOM } from './config';
import { MARKER_IMAGE_PREFIX, TRAVELER_BADGE_COLOR, type MarkerImage } from './markers';

export interface MapPageConfig {
  styleUrl: string;
  center: [number, number];
  zoom: number;
  background: string;
  userDotColor: string;
  pinColor: string;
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
  return JSON.stringify({ ...config, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM, markerPrefix: MARKER_IMAGE_PREFIX, travelerBadgeColor: TRAVELER_BADGE_COLOR })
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
(function () {
  var post = function (m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  window.onerror = function (msg) { post({ type: 'error', code: 'runtime', message: String(msg).slice(0, 200) }); };
  if (typeof maplibregl === 'undefined') { post({ type: 'error', code: 'library', message: 'maplibre failed to load' }); return; }
  var cfg = JSON.parse(document.getElementById('cfg').textContent);

  // Offline package: every gzoff:// request is answered by the app from local files (base64).
  var offlineSeq = 0, offlinePending = {};
  function b64ToBuffer(b64) {
    var bin = atob(b64), len = bin.length, bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  if (cfg.offline) {
    maplibregl.addProtocol('gzoff', function (params) {
      return new Promise(function (resolve, reject) {
        var id = ++offlineSeq;
        var path = decodeURIComponent(params.url.replace('gzoff://', ''));
        offlinePending[id] = { resolve: resolve, reject: reject, type: params.type, path: path };
        post({ type: 'offlineRequest', id: id, path: path });
      });
    });
  }
  function offlineResponse(id, data) {
    var p = offlinePending[id]; if (!p) return; delete offlinePending[id];
    if (data === null) {
      // Outside the downloaded area or a missing glyph range: an empty response renders as "nothing", not an error.
      if (p.path.indexOf('tiles/') === 0 || p.path.indexOf('glyphs/') === 0) p.resolve({ data: new ArrayBuffer(0) });
      else p.reject(new Error('offline file missing: ' + p.path));
      return;
    }
    var buf = b64ToBuffer(data);
    if (p.type === 'json') p.resolve({ data: JSON.parse(new TextDecoder().decode(buf)) });
    else if (p.type === 'string') p.resolve({ data: new TextDecoder().decode(buf) });
    else p.resolve({ data: buf });
  }
  var empty = { type: 'FeatureCollection', features: [] };
  var userData = empty;
  var pinData = empty;
  var placesData = empty;
  var friendsData = empty;
  var emergencyData = empty;
  // Friends' profile photos as round map images ("fa-<username>"); the coloured dot shows until one loads.
  var avatarLoaded = {};
  function loadFriendAvatar(username, url) {
    if (!url || typeof url !== 'string' || url.indexOf('https://') !== 0 || avatarLoaded[username] === url) return;
    avatarLoaded[username] = url;
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      var s = 72, c = document.createElement('canvas'); c.width = s; c.height = s;
      var g = c.getContext('2d');
      g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2); g.closePath(); g.save(); g.clip();
      var side = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, s, s);
      g.restore();
      g.lineWidth = 5; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2); g.stroke();
      var id = 'fa-' + username;
      try {
        var data = g.getImageData(0, 0, s, s);
        if (map.hasImage(id)) map.updateImage(id, data); else map.addImage(id, data, { pixelRatio: 1 });
      } catch (e) { avatarLoaded[username] = null; }
    };
    img.onerror = function () { avatarLoaded[username] = null; };
    img.src = url;
  }
  var longPressEnabled = false;
  var map = new maplibregl.Map({
    container: 'map', style: cfg.styleUrl, center: cfg.center, zoom: cfg.zoom,
    minZoom: cfg.minZoom, maxZoom: cfg.maxZoom, maxPitch: 0, dragRotate: true, pitchWithRotate: false,
    attributionControl: { compact: true }
  });
  // Two-finger rotation is allowed (owner request); tilt stays off.
  map.touchPitch.disable();
  var styleReady = false;

  function localizeLabels() {
    var layers = map.getStyle().layers || [];
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      if (l.type !== 'symbol' || !l.layout || !l.layout['text-field']) continue;
      if (JSON.stringify(l.layout['text-field']).indexOf('name') === -1) continue;
      map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:' + cfg.language], ['get', 'name'], ['get', 'name:latin']]);
    }
  }

  function registerMarkers() {
    cfg.markers.forEach(function (m) {
      if (map.hasImage(m.id)) return;
      var img = new Image(64, 64);
      img.onload = function () { if (!map.hasImage(m.id)) map.addImage(m.id, img, { pixelRatio: 2 }); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m.svg);
    });
  }

  // OpenStreetMap POIs of the base map for the selected categories (map's own icons). Added below Gezgin's places.
  var osmFilter = { classes: [], subclasses: [], excludeSubclasses: [], peaks: false };
  var osmLabel = ['step', ['zoom'], '', 14, ['coalesce', ['get', 'name:' + cfg.language], ['get', 'name'], ['get', 'name:latin']]];
  function addOsmLayers() {
    if (map.getLayer('osm-poi') || !map.getSource('openmaptiles')) return;
    var before = map.getLayer('clusters') ? 'clusters' : undefined;
    map.addLayer({ id: 'osm-poi', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', minzoom: 12,
      layout: { visibility: 'none', 'icon-image': ['get', 'class'], 'icon-size': 1.1, 'text-field': osmLabel,
        'text-font': ['Noto Sans Italic'], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.8],
        'text-optional': true, 'text-max-width': 9 },
      paint: { 'text-color': '#555', 'text-halo-color': '#ffffff', 'text-halo-width': 1 } }, before);
    map.addLayer({ id: 'osm-peak', type: 'symbol', source: 'openmaptiles', 'source-layer': 'mountain_peak', minzoom: 10,
      filter: ['match', ['get', 'class'], ['peak', 'volcano'], true, false],
      layout: { visibility: 'none', 'icon-image': 'mountain', 'text-field': osmLabel, 'text-font': ['Noto Sans Italic'],
        'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.8], 'text-optional': true },
      paint: { 'text-color': '#555', 'text-halo-color': '#ffffff', 'text-halo-width': 1 } }, before);
    applyOsmFilter();
  }
  function applyOsmFilter() {
    if (!map.getLayer('osm-poi')) return;
    var f = osmFilter;
    var any = f.classes.length > 0 || f.subclasses.length > 0;
    map.setFilter('osm-poi', ['all', ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false],
      ['any',
        ['all', ['in', ['get', 'class'], ['literal', f.classes]], ['!', ['in', ['coalesce', ['get', 'subclass'], ''], ['literal', f.excludeSubclasses]]]],
        ['in', ['coalesce', ['get', 'subclass'], ''], ['literal', f.subclasses]]]]);
    map.setLayoutProperty('osm-poi', 'visibility', any ? 'visible' : 'none');
    map.setLayoutProperty('osm-peak', 'visibility', f.peaks ? 'visible' : 'none');
  }

  // Route (straight line through the stops) + recorded track. Drawn below Gezgin places.
  var routeData = empty, trackData = empty, stopData = empty;
  function addRouteLayers() {
    if (map.getSource('route')) return;
    var before = map.getLayer('clusters') ? 'clusters' : undefined;
    map.addSource('track', { type: 'geojson', data: trackData });
    map.addSource('route', { type: 'geojson', data: routeData });
    map.addSource('route-stops', { type: 'geojson', data: stopData });
    map.addLayer({ id: 'track-line', type: 'line', source: 'track', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': cfg.userDotColor, 'line-width': 5, 'line-opacity': 0.85 } }, before);
    map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': cfg.clusterColor, 'line-width': 4, 'line-dasharray': [2, 1.5] } }, before);
    map.addLayer({ id: 'route-stops', type: 'circle', source: 'route-stops', paint: {
      'circle-radius': 11, 'circle-color': ['match', ['get', 'kind'], 'start', '#2F7A4F', 'end', '#B3261E', cfg.clusterColor],
      'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } }, before);
    map.addLayer({ id: 'route-stop-labels', type: 'symbol', source: 'route-stops', layout: {
      'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-allow-overlap': true },
      paint: { 'text-color': '#FFFFFF' } }, before);
  }
  function setRoute(r) {
    var stops = (r && r.stops) || [];
    routeData = stops.length > 1 ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {},
      geometry: { type: 'LineString', coordinates: stops.map(function (s) { return [s.lng, s.lat]; }) } }] } : empty;
    stopData = { type: 'FeatureCollection', features: stops.map(function (s) {
      return { type: 'Feature', properties: { label: String(s.label).slice(0, 3), kind: s.kind }, geometry: { type: 'Point', coordinates: [s.lng, s.lat] } };
    }) };
    var t = (r && r.track) || [];
    trackData = t.length > 1 ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {},
      geometry: { type: 'LineString', coordinates: t } }] } : empty;
    if (map.getSource('route')) {
      map.getSource('route').setData(routeData); map.getSource('route-stops').setData(stopData); map.getSource('track').setData(trackData);
    }
  }

  function addLayers() {
    addRouteLayers();
    if (!map.getSource('places')) {
      map.addSource('places', { type: 'geojson', data: placesData, cluster: true, clusterRadius: 48, clusterMaxZoom: 14 });
      map.addLayer({ id: 'clusters', type: 'circle', source: 'places', filter: ['has', 'point_count'], paint: {
        'circle-color': cfg.clusterColor, 'circle-opacity': 0.92, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 3,
        'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26] } });
      map.addLayer({ id: 'cluster-count', type: 'symbol', source: 'places', filter: ['has', 'point_count'], layout: {
        'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true },
        paint: { 'text-color': '#FFFFFF' } });
      map.addLayer({ id: 'places', type: 'symbol', source: 'places', filter: ['!', ['has', 'point_count']], layout: {
        'icon-image': ['concat', cfg.markerPrefix, ['get', 's']], 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
    }
    if (!map.getSource('emergency')) {
      // Emergency layer: a coloured disc with a letter per kind (hospital H, police P …).
      map.addSource('emergency', { type: 'geojson', data: emergencyData });
      map.addLayer({ id: 'emergency-dot', type: 'circle', source: 'emergency', paint: {
        'circle-radius': 11, 'circle-stroke-width': 2, 'circle-stroke-color': '#FFFFFF',
        'circle-color': ['match', ['get', 'kind'], 'hospital', '#C62828', 'health_center', '#AD1457', 'pharmacy', '#2E7D32',
          'police', '#1565C0', 'gendarmerie', '#33691E', 'fire_station', '#E65100', 'afad', '#6A1B9A', '#455A64'] } });
      map.addLayer({ id: 'emergency-letter', type: 'symbol', source: 'emergency', layout: {
        'text-field': ['get', 'letter'],
        'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true, 'text-ignore-placement': true },
        paint: { 'text-color': '#FFFFFF' } });
    }
    if (!map.getSource('friends')) {
      map.addSource('friends', { type: 'geojson', data: friendsData });
      map.addLayer({ id: 'friends-dot', type: 'circle', source: 'friends', paint: {
        'circle-radius': 8, 'circle-color': cfg.travelerBadgeColor, 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
      map.addLayer({ id: 'friends-avatar', type: 'symbol', source: 'friends', layout: {
        'icon-image': ['concat', 'fa-', ['get', 'username']], 'icon-size': 0.5, 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
      map.addLayer({ id: 'friends-label', type: 'symbol', source: 'friends', layout: {
        'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 1.6] },
        paint: { 'text-color': '#293330', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.5 } });
    }
    if (!map.getSource('pin')) {
      map.addSource('pin', { type: 'geojson', data: pinData });
      map.addLayer({ id: 'pin-dot', type: 'circle', source: 'pin', paint: {
        'circle-radius': 9, 'circle-color': cfg.pinColor, 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
    }
    if (!map.getSource('user')) {
      map.addSource('user', { type: 'geojson', data: userData });
      map.addLayer({ id: 'user-dot', type: 'circle', source: 'user', paint: {
        'circle-radius': 7, 'circle-color': cfg.userDotColor, 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
    }
  }

  // Hide the base map's own points of interest (OSM campsites, cafés, stops…): only Gezgin's
  // verified places are shown as places. Street, place and water names stay.
  function hideBasePois() {
    var layers = map.getStyle().layers || [];
    for (var i = 0; i < layers.length; i++) {
      if (layers[i]['source-layer'] === 'poi') map.setLayoutProperty(layers[i].id, 'visibility', 'none');
    }
  }

  map.on('style.load', function () { styleReady = true; localizeLabels(); hideBasePois(); registerMarkers(); addLayers(); addOsmLayers(); });
  map.once('load', function () { post({ type: 'ready' }); sendCamera(); });

  function sendCamera() {
    var c = map.getCenter(); var b = map.getBounds();
    post({ type: 'camera', center: [c.lng, c.lat], zoom: map.getZoom(), bearing: map.getBearing(), bounds: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] });
  }
  map.on('moveend', sendCamera);

  map.on('click', 'clusters', function (e) {
    var f = e.features && e.features[0]; if (!f) return;
    map.getSource('places').getClusterExpansionZoom(f.properties.cluster_id).then(function (z) {
      map.easeTo({ center: f.geometry.coordinates, zoom: Math.min(z, cfg.maxZoom) });
    });
  });
  map.on('click', 'places', function (e) {
    var f = e.features && e.features[0];
    if (f && f.properties && f.properties.id) post({ type: 'placePress', id: String(f.properties.id) });
  });
  ['emergency-dot', 'emergency-letter'].forEach(function (id) {
    map.on('click', id, function (e) {
      var f = e.features && e.features[0];
      if (f && f.properties && f.properties.id) post({ type: 'emergencyPress', id: String(f.properties.id) });
    });
  });
  ['friends-dot', 'friends-avatar', 'friends-label'].forEach(function (id) {
    map.on('click', id, function (e) {
      var f = e.features && e.features[0];
      if (f && f.properties && f.properties.username) post({ type: 'friendPress', username: String(f.properties.username) });
    });
  });
  ['osm-poi', 'osm-peak'].forEach(function (id) {
    map.on('click', id, function (e) {
      // Gezgin's own places win when both are under the finger.
      if (map.queryRenderedFeatures(e.point, { layers: ['places', 'clusters', 'friends-dot', 'friends-avatar', 'friends-label', 'emergency-dot', 'emergency-letter'] }).length > 0) return;
      var f = e.features && e.features[0]; if (!f || !f.properties) return;
      var p = f.properties;
      var name = p['name:' + cfg.language] || p.name || null;
      post({ type: 'osmPress', name: name ? String(name).slice(0, 200) : null,
        cls: id === 'osm-peak' ? 'peak' : String(p['class'] || 'poi'), sub: p.subclass ? String(p.subclass) : null,
        lngLat: f.geometry.coordinates.slice(0, 2) });
    });
  });
  ['clusters', 'places', 'osm-poi', 'osm-peak'].forEach(function (id) {
    map.on('mouseenter', id, function () { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', id, function () { map.getCanvas().style.cursor = ''; });
  });

  // Long press (touch): 500 ms without moving more than 10 px.
  var lpTimer = null, lpStart = null;
  function cancelLongPress() { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }
  map.on('touchstart', function (e) {
    cancelLongPress();
    if (!longPressEnabled || !e.originalEvent || e.originalEvent.touches.length !== 1) return;
    lpStart = e.point; var at = e.lngLat;
    lpTimer = setTimeout(function () { lpTimer = null; post({ type: 'longPress', lngLat: [at.lng, at.lat] }); }, 500);
  });
  map.on('touchmove', function (e) { if (lpStart && (Math.abs(e.point.x - lpStart.x) > 10 || Math.abs(e.point.y - lpStart.y) > 10)) cancelLongPress(); });
  map.on('touchend', cancelLongPress);
  map.on('touchcancel', cancelLongPress);
  map.on('movestart', cancelLongPress);
  map.on('contextmenu', function (e) { if (longPressEnabled) post({ type: 'longPress', lngLat: [e.lngLat.lng, e.lngLat.lat] }); });

  map.on('error', function (e) {
    var m = e && e.error && e.error.message ? String(e.error.message) : 'map error';
    post({ type: 'error', code: styleReady ? 'runtime' : 'style', message: m.slice(0, 200) });
  });

  function toFeature(p) {
    return { type: 'Feature', properties: { id: p.id, c: p.c, s: p.s, t: p.t === true }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } };
  }

  window.__gezgin = { handle: function (cmd) {
    switch (cmd.type) {
      case 'flyTo': map.flyTo({ center: cmd.center, zoom: cmd.zoom, essential: true }); break;
      case 'setOsmFilter': osmFilter = cmd.filter; applyOsmFilter(); break;
      case 'setRoute': setRoute(cmd.route); break;
      case 'offlineResponse': offlineResponse(cmd.id, cmd.data); break;
      case 'setEmergency':
        emergencyData = { type: 'FeatureCollection', features: (cmd.points || []).map(function (p) {
          return { type: 'Feature', properties: { id: String(p.id), kind: String(p.kind), letter: String(p.letter || '').slice(0, 2) }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } };
        }) };
        if (map.getSource('emergency')) map.getSource('emergency').setData(emergencyData);
        break;
      case 'setFriends':
        friendsData = { type: 'FeatureCollection', features: (cmd.friends || []).map(function (f) {
          return { type: 'Feature', properties: { label: String(f.label).slice(0, 40), username: String(f.username).slice(0, 40) }, geometry: { type: 'Point', coordinates: [f.lng, f.lat] } };
        }) };
        (cmd.friends || []).forEach(function (f) { loadFriendAvatar(String(f.username).slice(0, 40), f.avatarUrl); });
        if (map.getSource('friends')) map.getSource('friends').setData(friendsData);
        break;
      case 'fitBounds':
        map.fitBounds([[cmd.bounds[0], cmd.bounds[1]], [cmd.bounds[2], cmd.bounds[3]]], { padding: cmd.padding, maxZoom: 15, duration: 0 });
        break;
      case 'resetNorth': map.easeTo({ bearing: 0, duration: 300 }); break;
      case 'zoomBy': map.easeTo({ zoom: map.getZoom() + cmd.delta, duration: 200 }); break;
      case 'setLongPress': longPressEnabled = !!cmd.enabled; if (!longPressEnabled) cancelLongPress(); break;
      case 'setPlaces':
        placesData = { type: 'FeatureCollection', features: (cmd.places || []).map(toFeature) };
        if (map.getSource('places')) map.getSource('places').setData(placesData);
        break;
      case 'setPin':
        pinData = cmd.pin ? { type: 'FeatureCollection', features: [{ type: 'Feature',
          properties: {}, geometry: { type: 'Point', coordinates: [cmd.pin.lng, cmd.pin.lat] } }] } : empty;
        if (map.getSource('pin')) map.getSource('pin').setData(pinData);
        break;
      case 'setUserLocation':
        userData = cmd.location ? { type: 'FeatureCollection', features: [{ type: 'Feature',
          properties: {}, geometry: { type: 'Point', coordinates: [cmd.location.lng, cmd.location.lat] } }] } : empty;
        if (map.getSource('user')) map.getSource('user').setData(userData);
        break;
    }
  } };
})();
</script>
</body></html>`;
}
