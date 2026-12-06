import { normalizeCamera } from '../useMapCamera';

describe('normalizeCamera', () => {
  const c = { center: [33, 39] as [number, number], zoom: 6.3, bearing: 0.3, bounds: [30, 37, 36, 41] as [number, number, number, number] };
  it('rounds zoom to half steps and snaps a near-north bearing', () => {
    const n = normalizeCamera(c, null);
    expect(n.zoom).toBe(6.5);
    expect(n.bearing).toBe(0);
    expect(normalizeCamera({ ...c, bearing: 12 }, null).bearing).toBe(12);
  });
  it('keeps the same bbox object for a tiny pan (no refetch)', () => {
    const first = normalizeCamera(c, null).bbox;
    const again = normalizeCamera({ ...c, bounds: [30.001, 37.001, 36.001, 41.001] }, first).bbox;
    expect(again).toBe(first);
  });
});
