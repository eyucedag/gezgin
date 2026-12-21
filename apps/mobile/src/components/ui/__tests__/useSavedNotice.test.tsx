import { act, renderHook } from '@testing-library/react-native';
import { useSavedNotice } from '../useSavedNotice';

describe('useSavedNotice', () => {
  it('shows "Saved." after markSaved and hides it when the user edits again', async () => {
    const { result, rerender } = await renderHook(({ dirty }: { dirty: boolean }) => useSavedNotice(dirty), { initialProps: { dirty: false } });
    expect(result.current.notice).toBeNull();
    await act(async () => result.current.markSaved());
    expect(result.current.notice).not.toBeNull();
    await rerender({ dirty: true });
    expect(result.current.notice).toBeNull();
    await rerender({ dirty: false });
    expect(result.current.notice).toBeNull();
  });
});
