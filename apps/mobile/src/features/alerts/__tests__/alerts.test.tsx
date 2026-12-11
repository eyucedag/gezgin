import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { topSeverity, useAreaAlerts, type AreaAlert } from '../api';

const mockRpc = jest.fn();
jest.mock('../../../lib/supabase', () => ({ requireSupabase: () => ({ rpc: (n: string, a: unknown) => mockRpc(n, a) }) }));

const alert = (severity: AreaAlert['severity']): AreaAlert => ({
  id: severity,
  title: 't',
  body: 'b',
  severity,
  ends_at: '2026-12-12T00:00:00Z',
  area_label: null,
  at_me: false,
  province_codes: null,
  lng: null,
  lat: null,
  radius_km: null,
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
);

beforeEach(() => jest.clearAllMocks());

describe('area alerts', () => {
  it('colours the banner by the most severe alert', () => {
    expect(topSeverity([])).toBeNull();
    expect(topSeverity([alert('info')])).toBe('info');
    expect(topSeverity([alert('info'), alert('warning')])).toBe('warning');
    expect(topSeverity([alert('warning'), alert('danger'), alert('info')])).toBe('danger');
  });

  it('sends only a ~1 km rounded position to the server', async () => {
    mockRpc.mockResolvedValue({ data: [], error: null });
    await renderHook(() => useAreaAlerts({ lng: 32.85412, lat: 39.92077 }, null), { wrapper });
    await waitFor(() => expect(mockRpc).toHaveBeenCalled());
    expect(mockRpc).toHaveBeenCalledWith('area_alerts_for', { p_lng: 32.85, p_lat: 39.92 });
  });

  it('does not ask the server without a position or map area', async () => {
    await renderHook(() => useAreaAlerts(null, null), { wrapper });
    expect(mockRpc).not.toHaveBeenCalled();
  });
});
