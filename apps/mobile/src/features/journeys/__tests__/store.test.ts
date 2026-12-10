import { useJourneys } from '../store';

jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(() => Promise.resolve()), getItem: jest.fn(() => Promise.resolve(null)) }));
jest.mock('expo-crypto', () => ({ randomUUID: () => '10000000-0000-4000-8000-000000000001' }));
const mockRpc = jest.fn(() => Promise.resolve({ error: null }));
const mockStatus = { value: 'active' as string };
const mockStale = jest.fn((_args: unknown) => Promise.resolve({ data: 1, error: null }));
jest.mock('../../../lib/supabase', () => ({
  requireSupabase: () => ({
    rpc: (fn: string, args: unknown) => (fn === 'finish_stale_journeys' ? mockStale(args) : (mockRpc as jest.Mock)(fn, args)),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: { status: mockStatus.value }, error: null }) }) }) }),
  }),
}));
jest.mock('../../../lib/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn(() => Promise.resolve()) } }));

const fix = (t: number, lat: number) => ({ t, lng: 29, lat, acc: 5 });

describe('journey store', () => {
  beforeEach(() => {
    mockRpc.mockClear();
    useJourneys.setState({ active: null, pending: [], syncing: false });
  });

  it('records filtered fixes and does not count distance across a pause', async () => {
    const s = useJourneys.getState();
    s.start({ routeId: null, routeTitle: null, stops: [], keepTrack: true });
    s.addFix(fix(0, 41));
    s.addFix(fix(60_000, 41.001)); // ~111 m
    s.setStatus('paused');
    s.addFix(fix(120_000, 41.002)); // ignored while paused
    s.setStatus('active');
    s.addFix(fix(180_000, 41.01)); // new segment after the pause: no distance
    s.addFix(fix(240_000, 41.011)); // ~111 m
    const j = useJourneys.getState().active;
    expect(j?.points).toHaveLength(4);
    expect(Math.round(j?.distanceM ?? 0)).toBe(222);
  });

  it('uploads start, points and totals; finished journeys leave the outbox once sent', async () => {
    const s = useJourneys.getState();
    s.start({ routeId: null, routeTitle: null, stops: [], keepTrack: true });
    await new Promise((r) => setTimeout(r, 0));
    useJourneys.getState().addFix(fix(0, 41));
    useJourneys.getState().finish();
    await new Promise((r) => setTimeout(r, 0));
    await useJourneys.getState().sync();
    const names = mockRpc.mock.calls.map((c) => (c as unknown[])[0]);
    expect(names).toContain('start_journey');
    expect(names).toContain('append_journey_points');
    expect(names).toContain('update_journey');
    expect(useJourneys.getState().pending).toHaveLength(0);
  });
});

describe('discarding a journey', () => {
  beforeEach(() => {
    mockRpc.mockClear();
    useJourneys.setState({ active: null, pending: [], syncing: false });
  });
  it('deletes an already uploaded journey on the server and keeps nothing locally', async () => {
    useJourneys.getState().start({ routeId: null, routeTitle: null, stops: [], keepTrack: true });
    await useJourneys.getState().sync(); // uploaded (start_journey)
    useJourneys.getState().discard();
    await new Promise((r) => setTimeout(r, 0));
    await useJourneys.getState().sync();
    const names = mockRpc.mock.calls.map((c) => (c as unknown[])[0]);
    expect(names).toContain('delete_journey');
    expect(useJourneys.getState().active).toBeNull();
    expect(useJourneys.getState().pending).toHaveLength(0);
  });
  it('keeps the raw last fix even when it is too inaccurate to record', () => {
    useJourneys.getState().start({ routeId: null, routeTitle: null, stops: [], keepTrack: true });
    useJourneys.getState().addFix({ t: 0, lng: 29, lat: 41, acc: 120 });
    const j = useJourneys.getState().active;
    expect(j?.points).toHaveLength(0);
    expect(j?.lastFix).toEqual({ lng: 29, lat: 41, acc: 120, t: 0 });
  });

  it('finishes a route journey here when the route owner ended it for everyone', async () => {
    useJourneys.getState().start({ routeId: 'r1', routeTitle: 'Likya', stops: [], keepTrack: false });
    const a = useJourneys.getState().active;
    if (a) useJourneys.setState({ active: { ...a, serverStarted: true } });
    mockStatus.value = 'active';
    expect(await useJourneys.getState().checkEnded()).toBeNull();
    expect(useJourneys.getState().active).not.toBeNull();
    mockStatus.value = 'finished';
    expect(await useJourneys.getState().checkEnded()).toBe('Likya');
    expect(useJourneys.getState().active).toBeNull();
  });

  it('closes server journeys the device does not have, keeping its own', async () => {
    useJourneys.setState({ loaded: false });
    await useJourneys.getState().finishStale();
    expect(mockStale).not.toHaveBeenCalled();
    useJourneys.getState().start({ routeId: null, routeTitle: null, stops: [], keepTrack: false });
    useJourneys.setState({ loaded: true });
    await useJourneys.getState().finishStale();
    expect(mockStale).toHaveBeenCalledWith({ p_keep: [useJourneys.getState().active?.id] });
  });
});
