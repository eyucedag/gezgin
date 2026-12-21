import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { fake, newQueryClient } from '../../../test/fakeSupabase';
import { usePointArea } from '../api';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={newQueryClient()}>{children}</QueryClientProvider>;

beforeEach(() => fake.reset());

describe('usePointArea', () => {
  it('returns province and district from the point_area rpc', async () => {
    fake.rpcData.point_area = [{ province: 'Muğla', district: 'Fethiye' }];
    const { result } = await renderHook(() => usePointArea(36.62, 29.12), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ province: 'Muğla', district: 'Fethiye' }));
    expect(fake.calls().find(([n]) => n === 'point_area')?.[1]).toEqual({ p_lat: 36.62, p_lng: 29.12 });
  });

  it('is empty outside known boundaries', async () => {
    fake.rpcData.point_area = [];
    const { result } = await renderHook(() => usePointArea(0, 0), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ province: null, district: null }));
  });
});
