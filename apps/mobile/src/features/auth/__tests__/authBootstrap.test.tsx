import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useAuthStore } from '../authStore';
import { useAuthBootstrap } from '../useAuthBootstrap';

const mockGetSession = jest.fn();
const mockReadStored = jest.fn();
const mockRestore = jest.fn();

jest.mock('../../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
    },
  },
}));
jest.mock('../storedSession', () => ({ readStoredSession: () => mockReadStored() }));
jest.mock('../../app/offlineCache', () => ({
  restoreOfflineCache: (_c: unknown, userId: string) => mockRestore(userId),
  clearOfflineCache: () => undefined,
  startOfflineCachePersist: () => () => undefined,
}));

const stored = { access_token: 'old', refresh_token: 'r', user: { id: 'u1' } };

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({ initialized: false, session: null, recovery: false, guest: false });
});

describe('auth bootstrap', () => {
  it('opens with the saved session when the device is offline', async () => {
    mockReadStored.mockResolvedValue(stored);
    mockGetSession.mockResolvedValue({ data: { session: null }, error: new AuthRetryableFetchError('Network request failed', 0) });
    await renderHook(() => useAuthBootstrap());
    await waitFor(() => expect(mockGetSession).toHaveBeenCalled());
    await waitFor(() => expect(useAuthStore.getState().initialized).toBe(true));
    expect(useAuthStore.getState().session?.user.id).toBe('u1');
    expect(mockRestore).toHaveBeenCalledWith('u1');
  });

  it('signs out when the server rejects the saved session', async () => {
    mockReadStored.mockResolvedValue(stored);
    mockGetSession.mockResolvedValue({ data: { session: null }, error: new AuthApiError('Invalid Refresh Token', 400, 'refresh_token_not_found') });
    await renderHook(() => useAuthBootstrap());
    await waitFor(() => expect(mockGetSession).toHaveBeenCalled());
    await waitFor(() => expect(useAuthStore.getState().session).toBeNull());
    expect(useAuthStore.getState().initialized).toBe(true);
  });

  it('uses the refreshed session when online', async () => {
    mockReadStored.mockResolvedValue(stored);
    const fresh = { ...stored, access_token: 'new' };
    mockGetSession.mockResolvedValue({ data: { session: fresh }, error: null });
    await renderHook(() => useAuthBootstrap());
    await waitFor(() => expect(useAuthStore.getState().session?.access_token).toBe('new'));
  });

  it('stays signed out when nothing is saved', async () => {
    mockReadStored.mockResolvedValue(null);
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    await renderHook(() => useAuthBootstrap());
    await waitFor(() => expect(useAuthStore.getState().initialized).toBe(true));
    expect(useAuthStore.getState().session).toBeNull();
    expect(mockRestore).not.toHaveBeenCalled();
  });
});
