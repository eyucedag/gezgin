import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { fake, newQueryClient } from '../../../test/fakeSupabase';
import { useAuthStore } from '../../auth/authStore';
import { useDailyPicksStore } from '../dailyPicksStore';
import { useDailyPicks } from '../useDailyPicks';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);

type Loc = { lat: number; lng: number } | null;
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={newQueryClient()}>{children}</QueryClientProvider>;
const renderPicks = (loc: Loc) => renderHook(({ loc: l }: { loc: Loc }) => useDailyPicks(l), { wrapper, initialProps: { loc } });

const row = (i: number, s: string) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, lng: 29 + i * 0.001, lat: 41, category: 'nature', subcategory: s, origin: 'osm', extra_subcategories: [] });
const subs = ['viewpoint', 'waterfall', 'lake', 'cave', 'museum', 'beach', 'viewpoint'];

beforeEach(() => {
  fake.reset();
  fake.rpcData.places_in_view = subs.map((s, i) => row(i, s));
  fake.rpcData.daily_place_candidates = [];
  fake.rpcData.point_area = [{ province: 'İstanbul', district: 'Fatih' }];
  useAuthStore.setState({ session: { user: { id: 'u1' } } as never, guest: false });
  useDailyPicksStore.setState({ userId: null, day: null, area: null, picks: [] });
});

const cityRow = (i: number, s: string, category = 'nature') => ({ area_key: 'İstanbul/Fatih', id: `00000000-0000-4000-8000-1000000000${String(i).padStart(2, '0')}`, lng: 28.5 + i * 0.05, lat: 41.2, category, subcategory: s });
const citySubs = ['viewpoint', 'waterfall', 'lake', 'cave', 'museum', 'beach', 'viewpoint', 'lake'];

describe('useDailyPicks', () => {
  it('picks from the whole district, far beyond the user, and stores the district', async () => {
    fake.rpcData.daily_place_candidates = citySubs.map((s, i) => cityRow(i, s));
    const { result } = await renderPicks({ lat: 41, lng: 29 });
    await waitFor(() => expect(result.current).toHaveLength(5));
    expect(result.current.every((p) => p.id.includes('-1000000000'))).toBe(true);
    expect(useDailyPicksStore.getState().area).toBe('İstanbul/Fatih');
    expect(fake.called('places_in_view')).toBe(false);
  });

  it('never offers travel needs, and picks again when the user is in another district', async () => {
    fake.rpcData.daily_place_candidates = [...citySubs.map((s, i) => cityRow(i, s)), cityRow(20, 'water', 'travel_needs'), cityRow(21, 'toilet', 'travel_needs')];
    const { result, rerender } = await renderPicks({ lat: 41, lng: 29 });
    await waitFor(() => expect(result.current).toHaveLength(5));
    expect(result.current.some((p) => p.category === 'travel_needs')).toBe(false);

    fake.rpcData.point_area = [{ province: 'Ankara', district: 'Çankaya' }];
    fake.rpcData.daily_place_candidates = citySubs.map((s, i) => ({ ...cityRow(i + 30, s), area_key: 'Ankara/Çankaya' }));
    await act(async () => rerender({ loc: { lat: 39.93, lng: 32.85 } }));
    await waitFor(() => expect(useDailyPicksStore.getState().area).toBe('Ankara/Çankaya'));
  });

  it('picks made for the whole province stay while the user is anywhere in that province', async () => {
    useDailyPicksStore.setState({ userId: 'u1', day: new Date().toLocaleDateString('sv-SE'), area: 'İstanbul', picks: [{ id: 'keep', lng: 29, lat: 41, category: 'nature', subcategory: 'cave' }] });
    const { result } = await renderPicks({ lat: 41, lng: 29 });
    await waitFor(() => expect(fake.called('point_area')).toBe(true));
    expect(result.current.map((p) => p.id)).toEqual(['keep']);
    expect(fake.called('daily_place_candidates')).toBe(false);
  });

  it('a district with too few places is topped up with places around the user', async () => {
    fake.rpcData.daily_place_candidates = [cityRow(0, 'viewpoint'), cityRow(1, 'lake')];
    const { result } = await renderPicks({ lat: 41, lng: 29 });
    await waitFor(() => expect(result.current).toHaveLength(5));
    expect(fake.called('places_in_view')).toBe(true);
    expect(result.current.some((p) => p.id.includes('-1000000000'))).toBe(true);
  });


  it('picks five nearby places once, then keeps them for the day even if the user moves', async () => {
    const { result, rerender } = await renderPicks({ lat: 41, lng: 29 });
    await waitFor(() => expect(result.current).toHaveLength(5));
    const first = result.current.map((p) => p.id);
    fake.rpc.mockClear();
    await act(async () => rerender({ loc: { lat: 41.03, lng: 29.03 } }));
    expect(result.current.map((p) => p.id)).toEqual(first);
    expect(fake.called('places_in_view')).toBe(false);
  });

  it('a new day replaces the stored picks', async () => {
    useDailyPicksStore.setState({ userId: 'u1', day: '2000-01-01', picks: [{ id: 'old', lng: 1, lat: 1, category: 'nature', subcategory: 'cave' }] });
    const { result } = await renderPicks({ lat: 41, lng: 29 });
    await waitFor(() => expect(result.current).toHaveLength(5));
    expect(result.current.map((p) => p.id)).not.toContain('old');
  });

  it('guests and an unknown location get none', async () => {
    useAuthStore.setState({ session: null, guest: true });
    const guest = await renderPicks({ lat: 41, lng: 29 });
    expect(guest.result.current).toEqual([]);
    expect(fake.called('places_in_view')).toBe(false);
    guest.unmount();
    useAuthStore.setState({ session: { user: { id: 'u1' } } as never, guest: false });
    const noLoc = await renderPicks(null);
    expect(noLoc.result.current).toEqual([]);
    expect(fake.called('places_in_view')).toBe(false);
  });
});
