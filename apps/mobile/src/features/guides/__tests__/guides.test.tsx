import '../../../lib/i18n';
import { render, screen } from '@testing-library/react-native';
import GuidesList from '../../../app/guides';
import GuideDetail from '../../../app/guides/[id]';
import en from '../../../locales/en/translation.json';
import tr from '../../../locales/tr/translation.json';
import { GUIDES, isGuideId, sectionCount } from '../guides';

let mockId = 'first_aid';
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: mockId }),
}));

type Tree = { [k: string]: string | Tree };
const guidesOf = (d: unknown) => (d as { guides: { items: Record<string, Tree> } }).guides.items;

describe('guides content', () => {
  it('every guide has a title, an intro and at least four sections with text, in Turkish and English', () => {
    for (const data of [tr, en]) {
      const items = guidesOf(data);
      for (const { id } of GUIDES) {
        const g = items[id] as Record<string, string>;
        expect(typeof g.title).toBe('string');
        expect(typeof g.intro).toBe('string');
        const has = (k: string) => typeof g[k.split('.').pop() as string] === 'string';
        const n = sectionCount(has, id);
        expect(n).toBeGreaterThanOrEqual(4);
        for (let i = 1; i <= n; i++) expect((g[`p${i}`] ?? '').length).toBeGreaterThan(20);
      }
    }
  });
  it('knows its own ids', () => {
    expect(isGuideId('water')).toBe(true);
    expect(isGuideId('nope')).toBe(false);
    expect(isGuideId(undefined)).toBe(false);
  });
});

describe('guides screens', () => {
  it('lists every guide and the disclaimer', async () => {
    await render(<GuidesList />);
    expect(screen.getByText('Çıkmadan önce')).toBeTruthy();
    expect(screen.getByText('Temel ilk yardım')).toBeTruthy();
    expect(screen.getByText(/ilk yardım eğitiminin yerini tutmaz/)).toBeTruthy();
  });
  it('shows one guide with its sections', async () => {
    mockId = 'first_aid';
    await render(<GuideDetail />);
    expect(screen.getByText('Kesik ve kanama')).toBeTruthy();
    expect(screen.getByText('Hipotermi (aşırı üşüme)')).toBeTruthy();
    expect(screen.getByText('Sıcak çarpması')).toBeTruthy();
  });
  it('shows an error for an unknown guide', async () => {
    mockId = 'nope';
    await render(<GuideDetail />);
    expect(screen.queryByText('Kesik ve kanama')).toBeNull();
  });
});
