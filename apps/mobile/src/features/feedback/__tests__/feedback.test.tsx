import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { useAuthStore } from '../../auth/authStore';
import { FEEDBACK_SCREENSHOT_MAX_BYTES, useSubmitFeedback } from '../api';

const mockRpc = jest.fn();
jest.mock('../../../lib/supabase', () => ({ requireSupabase: () => ({ rpc: (n: string, a: unknown) => mockRpc(n, a) }) }));
const mockUpload = jest.fn();
jest.mock('../../media/pickImage', () => ({ uploadJpeg: (...a: unknown[]) => mockUpload(...a) }));
jest.mock('expo-device', () => ({ modelName: 'iPhone 15' }));
jest.mock('expo-constants', () => ({ expoConfig: { version: '1.0.0' } }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  mockRpc.mockResolvedValue({ error: null });
  useAuthStore.setState({ session: { user: { id: 'u1' } } as never });
});

describe('feedback', () => {
  it('uploads the screenshot to my folder and sends its path with device info', async () => {
    mockUpload.mockResolvedValue('u1/123.jpg');
    const { result } = await renderHook(() => useSubmitFeedback(), { wrapper });
    await act(() => result.current.mutateAsync({ kind: 'bug', description: 'Harita açılmıyor', screenshotUri: 'file://s.jpg' }));
    expect(mockUpload).toHaveBeenCalledWith('feedback', 'u1', 'file://s.jpg', FEEDBACK_SCREENSHOT_MAX_BYTES);
    expect(mockRpc).toHaveBeenCalledWith(
      'submit_feedback',
      expect.objectContaining({ p_kind: 'bug', p_description: 'Harita açılmıyor', p_screenshot_path: 'u1/123.jpg', p_app_version: '1.0.0', p_device_model: 'iPhone 15' }),
    );
  });

  it('sends without uploading when there is no screenshot', async () => {
    const { result } = await renderHook(() => useSubmitFeedback(), { wrapper });
    await act(() => result.current.mutateAsync({ kind: 'suggestion', description: 'Öneri metni', screenshotUri: null }));
    expect(mockUpload).not.toHaveBeenCalled();
    expect(mockRpc).toHaveBeenCalledWith('submit_feedback', expect.objectContaining({ p_screenshot_path: undefined }));
  });
});
