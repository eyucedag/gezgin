/** Map page script part: Offline package: answers gzoff:// requests from the app (base64 files). Plain ES5, runs inside the WebView. */
export const offlineScript = `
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
`;
