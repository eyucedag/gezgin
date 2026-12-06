import '../../../lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { PlaceInfo, daysAgo, seasonText } from '../PlaceInfo';
import type { PlaceDetail } from '../api';

const mockRpc = jest.fn((_name: string, _args: unknown) => Promise.resolve({ data: null, error: null }));
jest.mock('../../../lib/supabase', () => ({ requireSupabase: () => ({ rpc: (n: string, a: unknown) => mockRpc(n, a) }) }));

const name = (m: number) => ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][m - 1] ?? '';

const place = (over: Partial<PlaceDetail> = {}): PlaceDetail => ({
  id: '00000000-0000-4000-8000-0000000000a1',
  name: 'Şelale',
  description: '',
  category: 'nature',
  subcategory: 'waterfall',
  extra_subcategories: [],
  lng: 30,
  lat: 37,
  approximate: false,
  address: null,
  origin: 'admin',
  attributes: {},
  verification_level: 'community',
  last_verified_at: null,
  created_at: '2026-01-01T00:00:00Z',
  has_official_source: false,
  sources: [],
  ...over,
});

function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('place info helpers', () => {
  it('joins season months into ranges, wrapping over the new year', () => {
    expect(seasonText([6, 7, 8, 9], name)).toBe('Haz–Eyl');
    expect(seasonText([11, 12, 1, 2], name)).toBe('Kas–Şub');
    expect(seasonText([1, 3, 4], name)).toBe('Oca, Mar–Nis');
  });
  it('counts whole days', () => {
    expect(daysAgo('2026-12-01T10:00:00Z', new Date('2026-12-03T11:00:00Z'))).toBe(2);
    expect(daysAgo('2026-12-04T10:00:00Z', new Date('2026-12-03T11:00:00Z'))).toBe(0);
  });
});

describe('PlaceInfo', () => {
  beforeEach(() => mockRpc.mockClear());

  it('shows hours, price and the last confirmation; a tap sends the answer', async () => {
    await wrap(
      <PlaceInfo
        place={place({ opening_hours: 'Her gün 09.00–18.00', price_kind: 'paid', price_note: '50 TL', last_open_at: new Date().toISOString(), open_confirmations: 4, closed_reports: 1 })}
        guest={false}
        isAdmin={false}
      />,
    );
    expect(screen.getByText('Her gün 09.00–18.00')).toBeTruthy();
    expect(screen.getByText('Ücretli · 50 TL')).toBeTruthy();
    expect(screen.getByText(/bugün · son 90 günde 4 onay/)).toBeTruthy();
    expect(screen.getByText('Son 30 günde 1 kişi kapanmış dedi')).toBeTruthy();
    expect(screen.queryByText('Pratik bilgileri düzenle')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Kapanmış'));
    expect(mockRpc).toHaveBeenCalledWith('confirm_place_status', { p_place_id: '00000000-0000-4000-8000-0000000000a1', p_open: false });
  });

  it('guests see the summary but no buttons', async () => {
    await wrap(<PlaceInfo place={place()} guest isAdmin={false} />);
    expect(screen.getByText('Henüz kimse açık olduğunu onaylamadı.')).toBeTruthy();
    expect(screen.queryByLabelText('Açıktı')).toBeNull();
  });

  it('admins can edit the info', async () => {
    await wrap(<PlaceInfo place={place()} guest={false} isAdmin />);
    await fireEvent.press(screen.getByText('Pratik bilgi ekle'));
    await fireEvent.changeText(screen.getByLabelText('Açılış saatleri'), 'Hafta sonu');
    await fireEvent.press(screen.getByLabelText('Ücretsiz'));
    await fireEvent.press(screen.getByText('Kaydet'));
    expect(mockRpc).toHaveBeenCalledWith('admin_set_place_info', expect.objectContaining({ p_opening_hours: 'Hafta sonu', p_price_kind: 'free', p_season_months: [] }));
  });
});
