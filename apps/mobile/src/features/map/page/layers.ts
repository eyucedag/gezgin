/** Map page script part: Label localisation, marker images and all Gezgin sources/layers. Plain ES5, runs inside the WebView. */
export const layersScript = `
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
    if (!map.getSource('density')) {
      // Zoomed-out summary: a soft heat layer from per-cell counts (the app sends it only below its density zoom).
      map.addSource('density', { type: 'geojson', data: densityData });
      map.addLayer({ id: 'density-heat', type: 'heatmap', source: 'density', paint: {
        'heatmap-weight': ['interpolate', ['linear'], ['ln', ['+', 1, ['get', 'n']]], 0, 0, 0.69, 0.45, 4, 1],
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 3, 1.2, 8, 2],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 3, 22, 8, 42],
        'heatmap-opacity': 0.85,
        'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'],
          0, 'rgba(0,0,0,0)', 0.1, cfg.heatColors[0], 0.4, cfg.heatColors[1], 0.7, cfg.heatColors[2], 1, cfg.heatColors[3]] } });
      // How many places: nearby cells are clustered so the numbers do not crowd; a cluster shows its cells' sum.
      map.addSource('density-count', { type: 'geojson', data: densityData, cluster: true, clusterRadius: 70, clusterMaxZoom: 9,
        clusterProperties: { total: ['+', ['get', 'n']] } });
      map.addLayer({ id: 'density-count', type: 'symbol', source: 'density-count', layout: {
        'text-field': ['number-format', ['coalesce', ['get', 'total'], ['get', 'n']], { locale: cfg.language === 'tr' ? 'tr-TR' : 'en-GB' }],
        'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': false },
        paint: { 'text-color': '#293330', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } });
    }
    if (!map.getSource('places')) {
      map.addSource('places', { type: 'geojson', data: placesData, cluster: true, clusterRadius: 48, clusterMaxZoom: 14 });
      // Today's picks: a soft ring and dot under the markers (so a marker hides the dot, a hidden category still shows it).
      map.addSource('highlights', { type: 'geojson', data: highlightData });
      map.addLayer({ id: 'highlight-ring', type: 'circle', source: 'highlights', paint: {
        'circle-radius': 24, 'circle-color': cfg.clusterColor, 'circle-opacity': 0.22,
        'circle-stroke-color': cfg.clusterColor, 'circle-stroke-width': 3, 'circle-stroke-opacity': 0.9 } });
      map.addLayer({ id: 'highlight-dot', type: 'circle', source: 'highlights', paint: {
        'circle-radius': 6, 'circle-color': cfg.clusterColor, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } });
      map.addLayer({ id: 'clusters', type: 'circle', source: 'places', filter: ['has', 'point_count'], paint: {
        'circle-color': cfg.clusterColor, 'circle-opacity': 0.92, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 3,
        'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26] } });
      map.addLayer({ id: 'cluster-count', type: 'symbol', source: 'places', filter: ['has', 'point_count'], layout: {
        'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true },
        paint: { 'text-color': '#FFFFFF' } });
      map.addLayer({ id: 'places', type: 'symbol', source: 'places', filter: ['!', ['has', 'point_count']], layout: {
        'icon-image': ['concat', cfg.markerPrefix, ['get', 's']], 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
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
      // Direction the phone points: a translucent cone under the dot, turned with the compass heading.
      registerHeadingCone();
      map.addSource('user-heading', { type: 'geojson', data: headingData });
      map.addLayer({ id: 'user-heading', type: 'symbol', source: 'user-heading', layout: {
        'icon-image': 'user-heading-cone', 'icon-rotate': ['get', 'heading'], 'icon-rotation-alignment': 'map',
        'icon-pitch-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
      map.addSource('user', { type: 'geojson', data: userData });
      map.addLayer({ id: 'user-dot', type: 'circle', source: 'user', paint: {
        'circle-radius': 7, 'circle-color': cfg.userDotColor, 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
    }
  }

  // Cone pointing north (up); 'icon-rotate' turns it clockwise by the heading in degrees.
  function registerHeadingCone() {
    if (map.hasImage('user-heading-cone')) return;
    var s = 128, c = document.createElement('canvas');
    c.width = s; c.height = s;
    var g = c.getContext('2d');
    var m = s / 2, r = s / 2 - 2, a = 38 * Math.PI / 180, up = -Math.PI / 2;
    g.beginPath();
    g.moveTo(m, m);
    g.arc(m, m, r, up - a, up + a);
    g.closePath();
    g.globalAlpha = 0.4;
    g.fillStyle = cfg.userDotColor;
    g.fill();
    map.addImage('user-heading-cone', g.getImageData(0, 0, s, s), { pixelRatio: 2 });
  }

  // Cone data = the user's point with the current heading; empty while either is unknown.
  function refreshHeading() {
    var f = userData.features && userData.features[0];
    headingData = f && userHeading !== null
      ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { heading: userHeading }, geometry: f.geometry }] }
      : empty;
    if (map.getSource('user-heading')) map.getSource('user-heading').setData(headingData);
  }

  // Hide the base map's own points of interest (OSM campsites, cafés, stops…): only Gezgin's
  // verified places are shown as places. Street, place and water names stay.
  function hideBasePois() {
    var layers = map.getStyle().layers || [];
    for (var i = 0; i < layers.length; i++) {
      if (layers[i]['source-layer'] === 'poi') map.setLayoutProperty(layers[i].id, 'visibility', 'none');
    }
  }
`;
