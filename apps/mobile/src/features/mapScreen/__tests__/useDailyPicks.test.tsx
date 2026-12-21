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
  useAuthStore.setState({ session: { user: { id: 'u1' } } as never, guest: false });
  useDailyPicksStore.setState({ userId: null, day: null, picks: [] });
});

describe('useDailyPicks', () => {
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
