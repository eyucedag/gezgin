import { OFFLINE_PATH, corridorTiles, planTiles, samplePath } from '../tiles';

const route = [
  { lng: 29.12, lat: 36.55 },
  { lng: 29.16, lat: 36.52 },
  { lng: 29.13, lat: 36.49 },
];

describe('offline tile planning', () => {
  it('samples the straight legs', () => {
    expect(samplePath(route).length).toBeGreaterThan(10);
  });
  it('covers the corridor at every zoom and stays within the OpenFreeMap limit', () => {
    const plan = planTiles(route);
    expect(plan).not.toBeNull();
    expect(plan?.maxZoom).toBe(14);
    expect(plan?.tiles.length).toBeLessThanOrEqual(3000);
    expect(plan?.tiles).toContain('6/37/25');
  });
  it('lowers the detail for long routes and gives up when even that is too much', () => {
    const r = (pts: number[][]) => pts.map(([lng, lat]) => ({ lng: lng as number, lat: lat as number }));
    expect(planTiles(r([[26, 40], [33, 37]]))?.maxZoom).toBe(14); // ~650 km fits at full detail
    expect(planTiles(r([[26, 42], [44, 37]]))?.maxZoom).toBe(13); // ~1,500 km
    const zig = [[26, 42], [44, 37], [26, 36], [44, 41]];
    expect(planTiles(r(zig))?.maxZoom).toBe(12);
    const huge = Array.from({ length: 6 }, (_, i) => zig.map(([lng, lat]) => [lng as number, (lat as number) + i * 0.3])).flat();
    expect(planTiles(r(huge))).toBeNull();
    expect(corridorTiles(route, 12).length).toBeLessThan(corridorTiles(route, 14).length);
  });
  it('allows only package files to be read by the map page', () => {
    for (const ok of ['style.json', 'sprite/ofm@2x.png', 'glyphs/Noto Sans Regular/256-511.pbf', 'tiles/14/9530/6420.pbf']) expect(OFFLINE_PATH.test(ok)).toBe(true);
    for (const bad of ['../secrets.json', 'tiles/14/../../x.pbf', '/etc/passwd', 'glyphs/Evil/0-255.pbf', 'style.json/../x']) expect(OFFLINE_PATH.test(bad)).toBe(false);
  });
});

describe('base64 for the map bridge', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { toBase64 } = require('../packages') as typeof import('../packages');
  it('matches the standard encoding', () => {
    for (const s of ['', 'a', 'ab', 'abc', 'Gezgin ğış']) expect(toBase64(new TextEncoder().encode(s))).toBe(Buffer.from(s, 'utf8').toString('base64'));
  });
});
