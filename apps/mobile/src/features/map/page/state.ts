/** Map page script part: Layer data, friend avatars and the MapLibre map instance. Plain ES5, runs inside the WebView. */
export const stateScript = `
  var empty = { type: 'FeatureCollection', features: [] };
  var userData = empty;
  var userHeading = null;
  var headingData = empty;
  var pinData = empty;
  var highlightData = empty;
  var placesData = empty;
  var friendsData = empty;
  var densityData = empty;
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
`;
