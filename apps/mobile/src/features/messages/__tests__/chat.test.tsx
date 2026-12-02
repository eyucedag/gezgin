import '../../../lib/i18n';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Chat from '../../../app/chat/[id]';

const ME = '00000000-0000-4000-8000-00000000000a';
const OTHER = '00000000-0000-4000-8000-00000000000b';
const CONV = '00000000-0000-4000-8000-0000000000c1';

const mockState = {
  params: { id: CONV } as Record<string, string>,
  detail: null as unknown,
  messages: [] as unknown[],
  permission: undefined as string | undefined,
  send: jest.fn(),
  act: jest.fn(),
};

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  router: { push: jest.fn(), back: jest.fn() },
  useIsFocused: () => true,
  useLocalSearchParams: () => mockState.params,
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-0000000000f1' }));
jest.mock('../../auth/authStore', () => ({ useAuthStore: (sel: (s: unknown) => unknown) => sel({ session: { user: { id: ME } } }) }));
jest.mock('../api', () => ({
  MESSAGE_MAX: 4000,
  useConversationWith: () => ({ isPending: false, isError: false, data: null }),
  useConversationDetail: () => ({ isError: false, data: mockState.detail }),
  useThread: () => ({ data: { pages: [mockState.messages] }, isPending: false, isError: false, hasNextPage: false, isFetchingNextPage: false }),
  useMessagePermission: () => ({ data: mockState.permission }),
  useSendMessage: () => ({ mutate: mockState.send }),
  useMessageAction: () => ({ mutate: mockState.act, isPending: false, error: null }),
  useMarkRead: () => ({ mutate: jest.fn() }),
}));

const detail = (over: Record<string, unknown> = {}) => ({
  id: CONV,
  other_id: OTHER,
  other_username: 'bora',
  other_name: 'Bora İ.',
  other_avatar: null,
  status: 'active',
  is_request: false,
  waiting: false,
  can_send: true,
  other_read_at: null,
  ...over,
});
const msg = (id: string, sender: string, body: string, at: string) => ({ id, conversation_id: CONV, sender_id: sender, kind: 'text', body, deleted_at: null, created_at: at });

beforeEach(() => {
  mockState.params = { id: CONV };
  mockState.permission = undefined;
  mockState.send.mockReset();
  mockState.act.mockReset();
});

describe('chat screen', () => {
  it('shows "Görüldü" under my last message once the other person read it', async () => {
    mockState.detail = detail({ other_read_at: '2026-12-02T10:05:00Z' });
    mockState.messages = [msg('00000000-0000-4000-8000-000000000002', ME, 'Yarın yola çıkıyorum', '2026-12-02T10:00:00Z'), msg('00000000-0000-4000-8000-000000000001', OTHER, 'Selam!', '2026-12-02T09:00:00Z')];
    await render(<Chat />);
    expect(screen.getByText('Yarın yola çıkıyorum')).toBeTruthy();
    expect(screen.getByText('Görüldü')).toBeTruthy();
  });

  it('a request to me shows accept / decline instead of the text box', async () => {
    mockState.detail = detail({ status: 'request', is_request: true, can_send: true });
    mockState.messages = [msg('00000000-0000-4000-8000-000000000003', OTHER, 'Merhaba, rotan hakkında soru', '2026-12-02T09:00:00Z')];
    await render(<Chat />);
    expect(screen.getByText(/sana mesaj göndermek istiyor/)).toBeTruthy();
    expect(screen.queryByLabelText('Mesaj yaz')).toBeNull();
    await fireEvent.press(screen.getByText('Kabul et'));
    expect(mockState.act).toHaveBeenCalledWith({ kind: 'respond', conversationId: CONV, accept: true });
  });

  it('my pending request: no text box, explains why', async () => {
    mockState.detail = detail({ status: 'request', waiting: true, can_send: false });
    mockState.messages = [];
    await render(<Chat />);
    expect(screen.getByText(/yanıt bekliyor/)).toBeTruthy();
    expect(screen.queryByLabelText('Mesaj yaz')).toBeNull();
  });

  it('sending shows the message at once and calls the server with the conversation', async () => {
    mockState.detail = detail();
    mockState.messages = [];
    await render(<Chat />);
    await fireEvent.changeText(screen.getByLabelText('Mesaj yaz'), 'Kamp yeri güzel mi?');
    await fireEvent.press(screen.getByLabelText('Gönder'));
    expect(screen.getByText('Kamp yeri güzel mi?')).toBeTruthy();
    expect(screen.getByText('Gönderiliyor…')).toBeTruthy();
    expect(mockState.send.mock.calls[0]?.[0]).toEqual({ id: '00000000-0000-4000-8000-0000000000f1', body: 'Kamp yeri güzel mi?', conversationId: CONV });
    // Failure keeps the message with a retry hint.
    await act(async () => mockState.send.mock.calls[0]?.[1]?.onError?.(new Error('x')));
    expect(screen.getByText(/Gönderilemedi/)).toBeTruthy();
  });

  it('new chat with a stranger explains the request rule', async () => {
    mockState.params = { id: 'new', user: OTHER, name: 'Bora İ.' };
    mockState.detail = null;
    mockState.messages = [];
    mockState.permission = 'request';
    await render(<Chat />);
    expect(screen.getByText(/istek olarak gider/)).toBeTruthy();
    expect(screen.getByLabelText('Mesaj yaz')).toBeTruthy();
  });
});
