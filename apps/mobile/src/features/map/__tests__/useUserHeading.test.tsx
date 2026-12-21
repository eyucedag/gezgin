import { act, renderHook } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { useUserHeading } from '../useUserHeading';

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  watchHeadingAsync: jest.fn(),
}));

const perm = Location.getForegroundPermissionsAsync as jest.Mock;
const watch = Location.watchHeadingAsync as jest.Mock;
const remove = jest.fn();
let emit: (h: { trueHeading: number; magHeading: number }) => void = () => undefined;

beforeEach(() => {
  jest.useFakeTimers({ now: 1_000_000 });
  remove.mockClear();
  watch.mockClear();
  perm.mockResolvedValue({ granted: true });
  watch.mockImplementation(async (cb: typeof emit) => {
    emit = cb;
    return { remove };
  });
});
afterEach(() => jest.useRealTimers());

describe('useUserHeading', () => {
  it('reports the true heading, falling back to the magnetic one, and ignores tiny changes', async () => {
    const { result } = await renderHook(() => useUserHeading(true));
    await act(async () => {});
    await act(async () => emit({ trueHeading: 90.4, magHeading: 80 }));
    expect(result.current).toBe(90);
    jest.setSystemTime(1_001_000);
    await act(async () => emit({ trueHeading: 92, magHeading: 80 }));
    expect(result.current).toBe(90);
    jest.setSystemTime(1_002_000);
    await act(async () => emit({ trueHeading: -1, magHeading: 200 }));
    expect(result.current).toBe(200);
  });

  it('wraps around north when measuring the change', async () => {
    const { result } = await renderHook(() => useUserHeading(true));
    await act(async () => {});
    await act(async () => emit({ trueHeading: 359, magHeading: 359 }));
    jest.setSystemTime(1_001_000);
    await act(async () => emit({ trueHeading: 0.4, magHeading: 0.4 }));
    expect(result.current).toBe(359);
    jest.setSystemTime(1_002_000);
    await act(async () => emit({ trueHeading: 4, magHeading: 4 }));
    expect(result.current).toBe(4);
  });

  it('shows no direction without permission and stops listening when inactive', async () => {
    perm.mockResolvedValue({ granted: false });
    const denied = await renderHook(() => useUserHeading(true));
    await act(async () => {});
    expect(watch).not.toHaveBeenCalled();
    expect(denied.result.current).toBeNull();

    perm.mockResolvedValue({ granted: true });
    const { result, rerender } = await renderHook((p: { on: boolean }) => useUserHeading(p.on), { initialProps: { on: true } });
    await act(async () => {});
    await act(async () => emit({ trueHeading: 10, magHeading: 10 }));
    expect(result.current).toBe(10);
    await rerender({ on: false });
    expect(remove).toHaveBeenCalled();
    expect(result.current).toBeNull();
  });
});
