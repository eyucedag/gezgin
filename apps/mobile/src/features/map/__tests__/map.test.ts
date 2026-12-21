import { commandToScript, parseMapEvent } from '../bridge';
import { MAP_STYLE_URL, MAPLIBRE_ASSETS } from '../config';
import { buildMapHtml, serializeConfig } from '../mapHtml';

const cfg = {
  styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
  center: [35.24, 38.96] as [number, number],
  zoom: 5,
  background: '#F7F5EF',
  userDotColor: '#2F6690',
  language: 'tr',
  clusterColor: '#28483F',
  pinColor: '#B3261E',
  pickColor: '#B7791F',
  markers: [],
};

describe('map bridge (untrusted WebView messages)', () => {
  it('accepts valid events', () => {
    expect(parseMapEvent('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(parseMapEvent('{"type":"camera","center":[29,41],"zoom":10,"bounds":[28,40,30,42]}')).toEqual({
      type: 'camera',
      center: [29, 41],
      zoom: 10,
      bounds: [28, 40, 30, 42],
    });
    expect(parseMapEvent('{"type":"error","code":"style","message":"x"}')?.type).toBe('error');
  });
  it('rejects malformed, unknown or out-of-range events', () => {
    expect(parseMapEvent('not json')).toBeNull();
    expect(parseMapEvent('{"type":"evil"}')).toBeNull();
    expect(parseMapEvent('{"type":"camera","center":[500,41],"zoom":10,"bounds":[0,0,1,1]}')).toBeNull();
    expect(parseMapEvent('{"type":"error","code":"style","message":"' + 'x'.repeat(400) + '"}')).toBeNull();
    expect(parseMapEvent('x'.repeat(20_000))).toBeNull();
  });
  it('serializes commands as a safe script', () => {
    const script = commandToScript({ type: 'flyTo', center: [29, 41], zoom: 10 });
    expect(commandToScript({ type: 'setUserLocation', location: { lng: 1, lat: 2, accuracy: null } })).not.toContain('<');
    expect(commandToScript({ type: 'setUserHeading', heading: 123 })).toContain('"heading":123');
    expect(script).not.toContain('</script>');
    expect(script.startsWith('window.__gezgin')).toBe(true);
    expect(script.endsWith('true;')).toBe(true);
  });
});

describe('map page', () => {
  it('cannot be broken out of by config values', () => {
    const json = serializeConfig({ ...cfg, background: '</script><script>alert(1)</script>' });
    expect(json).not.toMatch(/[<>&]/);
    expect(JSON.parse(json).background).toBe('</script><script>alert(1)</script>');
  });
  it('loads pinned MapLibre with Subresource Integrity', () => {
    const html = buildMapHtml(cfg);
    expect(html).toContain(`src="${MAPLIBRE_ASSETS.js.url}" integrity="${MAPLIBRE_ASSETS.js.integrity}" crossorigin="anonymous"`);
    expect(html).toContain(`href="${MAPLIBRE_ASSETS.css.url}" integrity="${MAPLIBRE_ASSETS.css.integrity}"`);
    expect(MAPLIBRE_ASSETS.js.url).toContain(`@${MAPLIBRE_ASSETS.version}/`);
  });
  it('draws the phone heading as a smoothly turning cone around the location dot', () => {
    const html = buildMapHtml(cfg);
    expect(html).toContain("case 'setUserHeading'");
    // A DOM marker with a CSS transition, so the cone turns smoothly instead of in steps.
    expect(html).toContain("new maplibregl.Marker({ element: box, rotationAlignment: 'map'");
    expect(html).toContain('transition:transform');
    // The page script must still parse.
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '');
    for (const s of scripts) expect(() => new Function(s)).not.toThrow();
  });
  it("marks today's picks with a small light bulb on the marker and accepts them by command", () => {
    const html = buildMapHtml(cfg);
    expect(html).toContain("case 'setHighlights'");
    expect(html).toContain("id: 'highlight-bulb'");
    expect(html).not.toContain('highlight-ring');
    expect(commandToScript({ type: 'setHighlights', points: [{ id: 'p1', lng: 29, lat: 41 }] })).toContain('"setHighlights"');
    // Tapping a bulb opens the place, but never twice when a marker sits on top.
    expect(html).toContain("map.on('click', id, function (e) {\n      if (map.queryRenderedFeatures(e.point, { layers: ['places', 'clusters'] })");
    // The page script must still parse (a syntax error would break the whole map).
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '');
    expect(scripts.length).toBeGreaterThan(0);
    for (const code of scripts) expect(() => new Function(code)).not.toThrow();
  });
  it('hides the base map points of interest', () => {
    expect(buildMapHtml(cfg)).toContain("['source-layer'] === 'poi'");
  });
  it('never uses the OSM Foundation tile servers', () => {
    expect(MAP_STYLE_URL).not.toContain('tile.openstreetmap.org');
    expect(buildMapHtml(cfg)).not.toContain('tile.openstreetmap.org');
  });
});

describe('map page script', () => {
  it('parses (no syntax errors) and has no base-map POI layers', () => {
    const html = buildMapHtml(cfg);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '');
    expect(scripts.length).toBeGreaterThan(0);
    for (const s of scripts) expect(() => new Function(s)).not.toThrow();
    expect(html).not.toContain('osm-poi');
  });
});
