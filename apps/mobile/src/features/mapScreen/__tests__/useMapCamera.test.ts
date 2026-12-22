import { normalizeCamera } from '../useMapCamera';

describe('normalizeCamera', () => {
  const c = { center: [33, 39] as [number, number], zoom: 6.3, bearing: 0.3, bounds: [30, 37, 36, 41] as [number, number, number, number] };
  it('rounds zoom to half steps and snaps a near-north bearing', () => {
    const n = normalizeCamera(c, null);
    expect(n.zoom).toBe(6.5);
    expect(n.bearing).toBe(0);
    expect(normalizeCamera({ ...c, bearing: 12 }, null).bearing).toBe(12);
  });
  it('measures the visible width in kilometres at the middle latitude', () => {
    // 6 degrees of longitude at 39 N is about 519 km; 0.9 degrees is about 78 km
    expect(normalizeCamera(c, null).widthKm).toBe(519);
    expect(normalizeCamera({ ...c, bounds: [33, 39, 33.9, 39.5] }, null).widthKm).toBe(78);
  });
  it('keeps the same bbox object for a tiny pan (no refetch)', () => {
    const first = normalizeCamera(c, null).bbox;
    const again = normalizeCamera({ ...c, bounds: [30.001, 37.001, 36.001, 41.001] }, first).bbox;
    expect(again).toBe(first);
  });
});
