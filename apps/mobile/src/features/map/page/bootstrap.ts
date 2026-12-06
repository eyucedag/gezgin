/** Map page script part: Bridge to the app, error reporting and config parsing. Plain ES5, runs inside the WebView. */
export const bootstrapScript = `
  var post = function (m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  window.onerror = function (msg) { post({ type: 'error', code: 'runtime', message: String(msg).slice(0, 200) }); };
  if (typeof maplibregl === 'undefined') { post({ type: 'error', code: 'library', message: 'maplibre failed to load' }); return; }
  var cfg = JSON.parse(document.getElementById('cfg').textContent);

`;
