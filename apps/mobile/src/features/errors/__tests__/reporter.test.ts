import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../../auth/authStore';
import {
  flushErrorQueue,
  isReportableQueryError,
  keyLabel,
  normalizeScreen,
  reportError,
  resetReporterForTests,
  scrub,
  setCurrentScreen,
  toReport,
} from '../reporter';

const mockRpc = jest.fn();
jest.mock('../../../lib/supabase', () => ({ requireSupabase: () => ({ rpc: (n: string, a: unknown) => mockRpc(n, a) }) }));
jest.mock('expo-updates', () => ({ updateId: 'upd-1' }));
jest.mock('expo-device', () => ({ modelName: 'iPhone 15' }));
jest.mock('expo-constants', () => ({ expoConfig: { version: '1.0.0' } }));

const QUEUE_KEY = 'gezgin.errorQueue.v1';
const signIn = () => useAuthStore.setState({ session: { user: { id: 'u1' } } as never });
const queued = async () => JSON.parse((await AsyncStorage.getItem(QUEUE_KEY)) ?? '[]') as unknown[];

beforeEach(async () => {
  jest.clearAllMocks();
  resetReporterForTests();
  await AsyncStorage.clear();
  useAuthStore.setState({ session: null });
  mockRpc.mockResolvedValue({ data: true, error: null });
});

describe('privacy of error reports', () => {
  it('removes emails, tokens, coordinates and ids from the text', () => {
    const s = scrub('ayse@example.com Bearer abc.def eyJhbGc.eyJzdWIi.sig at 41.012345, 28.97654 id 3f1c2b4a-1111-4222-8333-444455556666');
    expect(s).not.toMatch(/ayse@example\.com|eyJhbGc|abc\.def|41\.012345|28\.97654|3f1c2b4a/);
    expect(s).toContain('[e-posta]');
    expect(s).toContain('[token]');
  });

  it('keeps the screen but not the record ids', () => {
    expect(normalizeScreen('/route/3f1c2b4a-1111-4222-8333-444455556666?tab=1')).toBe('/route/:id');
    expect(normalizeScreen('/equipment/42')).toBe('/equipment/:n');
    expect(normalizeScreen(null)).toBeNull();
  });

  it('labels a query by its name, without ids', () => {
    expect(keyLabel(['routes', 'one', '3f1c2b4a-1111-4222-8333-444455556666'])).toBe('routes/one');
    expect(keyLabel(['profile', 'mine', '3f1c2b4a-1111-4222-8333-444455556666'])).toBe('profile/mine');
  });

  it('builds a report with the error name, stack and current screen', () => {
    setCurrentScreen('/settings');
    const r = toReport(new TypeError('x is undefined'), 'render', true);
    expect(r).toMatchObject({ source: 'render', fatal: true, message: 'TypeError: x is undefined', screen: '/settings' });
    expect(r?.stack).toContain('TypeError');
    expect(toReport('   ', 'global', false)).toBeNull();
  });
});

describe('which query errors are reported', () => {
  it('reports bugs and server errors only', () => {
    expect(isReportableQueryError(Object.assign(new Error('bad shape'), { name: 'ZodError' }))).toBe(true);
    expect(isReportableQueryError(new TypeError('cannot read'))).toBe(true);
    expect(isReportableQueryError({ status: 500, message: 'boom' })).toBe(true);
    expect(isReportableQueryError(new TypeError('Network request failed'))).toBe(false);
    expect(isReportableQueryError({ status: 403, message: 'forbidden' })).toBe(false);
    expect(isReportableQueryError({ code: 'P0429', message: 'rate limit' })).toBe(false);
    expect(isReportableQueryError(null)).toBe(false);
  });
});

describe('sending', () => {
  it('sends a report with app and device info, and sends the same error only once', async () => {
    signIn();
    await reportError(new Error('boom'), 'global', true);
    await reportError(new Error('boom'), 'global', true);
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith(
      'report_client_error',
      expect.objectContaining({ p_source: 'global', p_message: 'boom', p_fatal: true, p_app_version: '1.0.0', p_update_id: 'upd-1', p_device_model: 'iPhone 15' }),
    );
    expect(await queued()).toEqual([]);
  });

  it('keeps reports on the device while signed out, and sends them after sign-in', async () => {
    await reportError(new Error('before sign-in'), 'global');
    expect(mockRpc).not.toHaveBeenCalled();
    expect(await queued()).toHaveLength(1);
    signIn();
    await flushErrorQueue();
    expect(mockRpc).toHaveBeenCalledWith('report_client_error', expect.objectContaining({ p_message: 'before sign-in' }));
    expect(await queued()).toEqual([]);
  });

  it('keeps reports while offline and drops ones older than 7 days', async () => {
    signIn();
    mockRpc.mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
    await reportError(new Error('offline error'), 'global');
    expect(await queued()).toHaveLength(1);

    mockRpc.mockResolvedValue({ data: true, error: null });
    mockRpc.mockClear();
    await flushErrorQueue(Date.now() + 8 * 24 * 60 * 60 * 1000);
    expect(mockRpc).not.toHaveBeenCalled();
    expect(await queued()).toEqual([]);
  });

  it('drops a report the server refuses instead of retrying it forever', async () => {
    signIn();
    mockRpc.mockResolvedValue({ data: null, error: { message: 'permission denied', code: '42501' } });
    await reportError(new Error('refused'), 'global');
    expect(await queued()).toEqual([]);
  });

  it('never throws, even when storage fails', async () => {
    signIn();
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(reportError(new Error('x'), 'global')).resolves.toBeUndefined();
  });
});
