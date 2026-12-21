/** Map page script part: Camera reports, taps, long press and map errors. Plain ES5, runs inside the WebView. */
export const eventsScript = `
  map.on('style.load', function () { styleReady = true; localizeLabels(); hideBasePois(); registerMarkers(); addLayers(); });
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
  // A tap on a pick's ring opens the place too (unless a marker or cluster is on top: that one handles the tap).
  ['highlight-ring', 'highlight-dot'].forEach(function (id) {
    map.on('click', id, function (e) {
      if (map.queryRenderedFeatures(e.point, { layers: ['places', 'clusters'] }).length > 0) return;
      var f = e.features && e.features[0];
      if (f && f.properties && f.properties.id) post({ type: 'placePress', id: String(f.properties.id) });
    });
  });
  ['friends-dot', 'friends-avatar', 'friends-label'].forEach(function (id) {
    map.on('click', id, function (e) {
      var f = e.features && e.features[0];
      if (f && f.properties && f.properties.username) post({ type: 'friendPress', username: String(f.properties.username) });
    });
  });
  ['clusters', 'places', 'highlight-ring'].forEach(function (id) {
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
`;
