import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Share } from 'react-native';
import { useDeleteAccount, useExportMyData } from '../api';

const mockInvoke = jest.fn();
const mockSignOut = jest.fn();
const mockRpc = jest.fn();
jest.mock('../../../lib/supabase', () => ({
  requireSupabase: () => ({
    rpc: (name: string) => mockRpc(name),
    functions: { invoke: (name: string, opts: unknown) => mockInvoke(name, opts) },
    auth: { signOut: (opts: unknown) => mockSignOut(opts) },
  }),
}));
const mockUnregister = jest.fn();
jest.mock('../../push/push', () => ({ unregisterThisDevice: () => mockUnregister() }));
const mockPreview = jest.fn();
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  File: Object.assign(
    class {
      create() {}
      write() {}
    },
    { preview: () => mockPreview() },
  ),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  mockUnregister.mockResolvedValue(undefined);
  mockSignOut.mockResolvedValue({ error: null });
});

describe('account deletion', () => {
  it('signs out on this device only after the server confirms the deletion', async () => {
    mockInvoke.mockResolvedValue({ data: { deleted: true }, error: null });
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(mockInvoke).toHaveBeenCalledWith('delete-account', { body: { confirm: 'DELETE' } });
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('keeps the session when the server did not delete the account', async () => {
    mockInvoke.mockResolvedValue({ data: { deleted: false }, error: null });
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow('delete_failed');
    });
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('still signs out when removing the push registration fails', async () => {
    mockInvoke.mockResolvedValue({ data: { deleted: true }, error: null });
    mockUnregister.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useDeleteAccount(), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(mockSignOut).toHaveBeenCalled();
  });
});

describe('data export', () => {
  it('shares the data as text when the file cannot be previewed', async () => {
    mockRpc.mockResolvedValue({ data: { profile: { username: 'gezgin1' } }, error: null });
    mockPreview.mockRejectedValue(new Error('no viewer'));
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    const { result } = await renderHook(() => useExportMyData(), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(mockRpc).toHaveBeenCalledWith('export_my_data');
    expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('gezgin1') });
  });
});
