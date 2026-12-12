import '../../../lib/i18n';
import { BADGES } from '@gezgin/shared';
import { render, screen } from '@testing-library/react-native';
import { BadgeGrid } from '../BadgeGrid';

jest.mock('../api', () => ({
  useBadgeMetrics: () => ({ data: { journeys: 1, distance_km: 0, visited: 0, provinces: 0, reviews: 0, contributions: 0 } }),
}));

describe('badges', () => {
  it('has unique ids and sorted thresholds per metric', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    for (const m of new Set(BADGES.map((b) => b.metric))) {
      const th = BADGES.filter((b) => b.metric === m).map((b) => b.threshold);
      expect([...th].sort((a, b) => a - b)).toEqual(th);
    }
  });
  it('marks only reached badges as earned', async () => {
    await render(<BadgeGrid userId="u" />);
    expect(screen.getByLabelText(/earned|kazanıldı/)).toBeTruthy();
    expect(screen.getAllByLabelText(/not earned|henüz/).length).toBe(BADGES.length - 1);
  });
});
