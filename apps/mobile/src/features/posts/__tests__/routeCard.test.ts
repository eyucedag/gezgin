import { clampZoom, MAX_ZOOM } from '../../../components/ui/ZoomableImage';
import { linePoints, routeCardSchema } from '../routeCard';

describe('route memory card', () => {
  it('accepts a card with only some details', () => {
    expect(routeCardSchema.parse({ title: 'Likya', distance_m: 42000 }).distance_m).toBe(42000);
  });
  it('fits the line into the box', () => {
    const pts = linePoints([[29.1, 36.6], [29.6, 36.2]], 300, 120).split(' ').map((p) => p.split(',').map(Number));
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(300);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(120);
    }
    expect(linePoints([], 300, 120)).toBe('');
  });
});

describe('photo zoom', () => {
  it('stays between 1× and the maximum', () => {
    expect(clampZoom(0.3)).toBe(1);
    expect(clampZoom(2.5)).toBe(2.5);
    expect(clampZoom(10)).toBe(MAX_ZOOM);
  });
});
