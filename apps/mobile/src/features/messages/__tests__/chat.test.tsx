import '../../../lib/i18n';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Chat from '../../../app/chat/[id]';
import { useOutbox } from '../outbox';

const ME = '00000000-0000-4000-8000-00000000000a';
const OTHER = '00000000-0000-4000-8000-00000000000b';
const CONV = '00000000-0000-4000-8000-0000000000c1';

const mockState = {
  params: { id: CONV } as Record<string, string>,
  detail: null as unknown,
  messages: [] as unknown[],
  permission: undefined as string | undefined,
  send: jest.fn(),
  sendLocation: jest.fn(),
  act: jest.fn(),
};

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  router: { push: jest.fn(), back: jest.fn() },
  useIsFocused: () => true,
  useLocalSearchParams: () => mockState.params,
}));
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  getCurrentPositionAsync: jest.fn(() => Promise.resolve({ coords: { longitude: 29.03, latitude: 41.0 } })),
  Accuracy: { Balanced: 3 },
}));
jest.mock('../../media/pickImage', () => ({ pickAndPrepareImage: jest.fn(), PhotoPermissionError: class extends Error {}, PhotoTooLargeError: class extends Error {} }));
jest.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-0000000000f1' }));
jest.mock('../../auth/authStore', () => ({ useAuthStore: (sel: (s: unknown) => unknown) => sel({ session: { user: { id: ME } } }) }));
jest.mock('../api', () => ({
  MESSAGE_MAX: 4000,
  useConversationWith: () => ({ isPending: false, isError: false, data: null }),
  useConversationDetail: () => ({ isError: false, data: mockState.detail }),
  useConversationPeople: () => ({ data: [] }),
  useThread: () => ({ data: { pages: [mockState.messages] }, isPending: false, isError: false, hasNextPage: false, isFetchingNextPage: false }),
  useMessagePermission: () => ({ data: mockState.permission }),
  useSendMessage: () => ({ mutateAsync: mockState.send }),
  useSendPhoto: () => ({ mutateAsync: jest.fn() }),
  useSendLocation: () => ({ mutateAsync: mockState.sendLocation }),
  useMessagePhotoUrls: () => ({ data: { 'u/p.jpg': 'https://example.invalid/p.jpg' } }),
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
  archived: false,
  route_id: null,
  ...over,
});
const msg = (id: string, sender: string, body: string, at: string, extra: Record<string, unknown> = {}) => ({
  id,
  conversation_id: CONV,
  sender_id: sender,
  kind: 'text',
  body,
  deleted_at: null,
  created_at: at,
  photo_path: null,
  photo_width: null,
  photo_height: null,
  lng: null,
  lat: null,
  place_id: null,
  location_label: null,
  route_id: null,
  route_snapshot: null,
  ...extra,
});

beforeEach(() => {
  mockState.params = { id: CONV };
  mockState.permission = undefined;
  mockState.send.mockReset();
  mockState.sendLocation.mockReset().mockResolvedValue(CONV);
  mockState.act.mockReset();
  useOutbox.setState({ byChat: {} });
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
    let fail: (e: Error) => void = () => undefined;
    mockState.send.mockReturnValue(new Promise((_ok, no) => (fail = no)));
    const first = await render(<Chat />);
    await fireEvent.changeText(screen.getByLabelText('Mesaj yaz'), 'Kamp yeri güzel mi?');
    await fireEvent.press(screen.getByLabelText('Gönder'));
    expect(screen.getByText('Kamp yeri güzel mi?')).toBeTruthy();
    expect(screen.getByText('Gönderiliyor…')).toBeTruthy();
    expect(mockState.send.mock.calls[0]?.[0]).toEqual({ id: '00000000-0000-4000-8000-0000000000f1', body: 'Kamp yeri güzel mi?', conversationId: CONV });
    // Failure keeps the message with a retry hint.
    await act(async () => fail(new Error('x')));
    expect(screen.getByText(/Gönderilemedi/)).toBeTruthy();
    // Leaving the chat and coming back keeps the failed message (with retry).
    await first.unmount();
    await render(<Chat />);
    expect(screen.getByText('Kamp yeri güzel mi?')).toBeTruthy();
    expect(screen.getByText(/Gönderilemedi/)).toBeTruthy();
  });

  it('renders photo and location messages; a location opens the map', async () => {
    const { router } = jest.requireMock<{ router: { navigate?: jest.Mock } }>('expo-router');
    router.navigate = jest.fn();
    mockState.detail = detail();
    mockState.messages = [
      msg('00000000-0000-4000-8000-000000000005', OTHER, '', '2026-12-02T10:01:00Z', { kind: 'location', lng: 30.5, lat: 36.5, location_label: 'Yayla Evi' }),
      msg('00000000-0000-4000-8000-000000000004', ME, 'Kamp yeri', '2026-12-02T10:00:00Z', { kind: 'photo', photo_path: 'u/p.jpg', photo_width: 800, photo_height: 600 }),
    ];
    await render(<Chat />);
    expect(screen.getByText('Kamp yeri')).toBeTruthy();
    expect(screen.getByLabelText('Fotoğrafı büyüt')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Yayla Evi, Haritada göster'));
    expect(router.navigate).toHaveBeenCalledWith('/');
  });

  it('renders a route message as a card that opens the sent copy', async () => {
    const { router } = jest.requireMock<{ router: { push: jest.Mock } }>('expo-router');
    router.push.mockClear();
    mockState.detail = detail();
    const snapshot = {
      title: 'Likya Yolu',
      mode: 'hiking',
      starts_on: null,
      ends_on: null,
      stops: [
        { name: 'Fethiye', stop_type: 'waypoint', lng: 29.1, lat: 36.6 },
        { name: 'Kaş', stop_type: 'overnight', lng: 29.6, lat: 36.2 },
      ],
    };
    mockState.messages = [msg('00000000-0000-4000-8000-000000000006', OTHER, '', '2026-12-02T10:00:00Z', { kind: 'route', route_snapshot: snapshot, location_label: 'Likya Yolu' })];
    await render(<Chat />);
    expect(screen.getByText('Likya Yolu')).toBeTruthy();
    expect(screen.getByText('Doğa yürüyüşü · 2 durak')).toBeTruthy();
    await fireEvent.press(screen.getByText('Rotayı gör'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/shared-route/[id]', params: { id: '00000000-0000-4000-8000-000000000006' } });
  });

  it('"Şu anki konumum" sends the current position', async () => {
    const rn = jest.requireActual<typeof import('react-native')>('react-native');
    const sheet = jest.spyOn(rn.ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((_o, cb) => cb(1));
    const alert = jest.spyOn(rn.Alert, 'alert').mockImplementation((_t, _m, buttons) => buttons?.[1]?.onPress?.());
    mockState.detail = detail();
    mockState.messages = [];
    await render(<Chat />);
    await fireEvent.press(screen.getByLabelText('Fotoğraf veya konum ekle'));
    await act(async () => {});
    expect(mockState.sendLocation.mock.calls[0]?.[0]).toMatchObject({ lng: 29.03, lat: 41.0, conversationId: CONV });
    sheet.mockRestore();
    alert.mockRestore();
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
