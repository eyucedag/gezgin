/** Map page script part: Command handler (window.__gezgin.handle) for messages from the app. Plain ES5, runs inside the WebView. */
export const commandsScript = `
  function toFeature(p) {
    return { type: 'Feature', properties: { id: p.id, c: p.c, s: p.s, t: p.t === true }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } };
  }

  window.__gezgin = { handle: function (cmd) {
    switch (cmd.type) {
      case 'flyTo': map.flyTo({ center: cmd.center, zoom: cmd.zoom, essential: true }); break;
      case 'setRoute': setRoute(cmd.route); break;
      case 'offlineResponse': offlineResponse(cmd.id, cmd.data); break;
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
      case 'setDensity':
        densityData = { type: 'FeatureCollection', features: (cmd.points || []).map(function (p) {
          return { type: 'Feature', properties: { n: Number(p.n) || 0 }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } };
        }) };
        if (map.getSource('density')) map.getSource('density').setData(densityData);
        if (map.getSource('density-count')) map.getSource('density-count').setData(densityData);
        break;
      case 'setHighlights':
        highlightData = { type: 'FeatureCollection', features: (cmd.points || []).slice(0, 20).map(function (p) {
          return { type: 'Feature', properties: { id: String(p.id) }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } };
        }) };
        if (map.getSource('highlights')) map.getSource('highlights').setData(highlightData);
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
        refreshHeading();
        break;
      case 'setUserHeading':
        userHeading = typeof cmd.heading === 'number' && isFinite(cmd.heading) ? cmd.heading : null;
        refreshHeading();
        break;
    }
  } };
`;
