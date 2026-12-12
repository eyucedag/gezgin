/**
 * Navigation guard tests: real root/auth/tabs layouts, stub screens.
 * Reproduces state transitions (signed out → needs profile → ready) without a backend.
 */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Pressable, Text } from 'react-native';
import { create } from 'zustand';
import { useAuthStore } from '../../auth/authStore';
import { useIntroStore } from '../../intro/introStore';
import { useLanguageStore } from '../languageStore';

type ProfileState = { isPending: boolean; isError: boolean; error: null; data: { id: string } | null; refetch: () => void };
const mockProfileStore = create<{ state: ProfileState }>(() => ({
  state: { isPending: false, isError: false, error: null, data: null, refetch: () => undefined },
}));

type NameState = { isPending: boolean; isError: boolean; error: null; data: { firstName: string; lastName: string } | null; refetch: () => void };
const mockNameStore = create<{ state: NameState }>(() => ({
  state: { isPending: false, isError: false, error: null, data: { firstName: 'Ece', lastName: 'Y' }, refetch: () => undefined },
}));

jest.mock('../../profile/api', () => ({
  useMyProfile: () => mockProfileStore((s) => s.state),
  useMyName: () => mockNameStore((s) => s.state),
}));
type LegalState = { accept: string[]; notice: string[] } | null;
const mockLegalStore = create<{ state: LegalState }>(() => ({ state: { accept: [], notice: [] } }));
jest.mock('../../kvkk/useLegalUpdates', () => ({ useLegalUpdates: () => mockLegalStore((s) => s.state) }));
jest.mock('../../journeys/JourneyTracker', () => ({ JourneyTracker: () => null }));
jest.mock('../../social/api', () => ({
  usePresenceHeartbeat: () => undefined,
}));
jest.mock('../../sharing/api', () => ({
  useLocationSharer: () => undefined,
}));
jest.mock('../../push/usePush', () => ({ usePushBootstrap: () => undefined }));
jest.mock('../../messages/api', () => ({
  useMessagesRealtime: () => undefined,
  useUnreadMessages: () => 0,
}));
jest.mock('../../auth/useAuthBootstrap', () => ({ useAuthBootstrap: () => undefined }));
jest.mock('../../../lib/env', () => ({
  env: { supabaseUrl: 'https://example.supabase.co', supabaseKey: 'sb_publishable_testtesttesttest', appEnv: 'development' },
}));
jest.mock('@expo-google-fonts/inter', () => ({
  useFonts: () => [true],
  Inter_400Regular: 1,
  Inter_500Medium: 1,
  Inter_600SemiBold: 1,
  Inter_700Bold: 1,
}));

/* eslint-disable @typescript-eslint/no-require-imports */
const RootLayout = require('../../../app/_layout').default;
const AuthLayout = require('../../../app/(auth)/_layout').default;
const TabsLayout = require('../../../app/(tabs)/_layout').default;
/* eslint-enable @typescript-eslint/no-require-imports */

const stub = (label: string) =>
  function Stub() {
    return <Text>{label}</Text>;
  };

function ProfileSetupStub() {
  // Mirrors the real screen: save profile, then hand control back to the router.
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
        ROUTE_AFTER_SAVE?.();
      }}
    >
      <Text>profile-setup</Text>
    </Pressable>
  );
}

function CallbackStub() {
  // Mirrors the real callback: exchange code → session, then router.replace('/').
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        useAuthStore.setState({ session: fakeSession });
        mockProfileStore.setState((st) => ({ state: { ...st.state, isPending: true } }));
        router.replace('/');
      }}
    >
      <Text>callback</Text>
    </Pressable>
  );
}

function NameSetupStub() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => mockNameStore.setState((s) => ({ state: { ...s.state, data: { firstName: 'Ece', lastName: 'Y' } } }))}
    >
      <Text>name-setup</Text>
    </Pressable>
  );
}

function IntroStub() {
  // Mirrors the real screen: finishing only marks the intro as seen; the guards move on.
  return (
    <Pressable accessibilityRole="button" onPress={() => useIntroStore.getState().markSeen()}>
      <Text>intro</Text>
    </Pressable>
  );
}

function LegalUpdateStub() {
  // Mirrors the real screen: accepting only refreshes the consent records; the guards move on.
  return (
    <Pressable accessibilityRole="button" onPress={() => mockLegalStore.setState({ state: { accept: [], notice: [] } })}>
      <Text>legal-update</Text>
    </Pressable>
  );
}

let ROUTE_AFTER_SAVE: (() => void) | undefined;

const routes = {
  _layout: RootLayout,
  '(auth)/_layout': AuthLayout,
  '(auth)/welcome': stub('welcome'),
  '(auth)/sign-in': stub('sign-in'),
  '(auth)/sign-up': stub('sign-up'),
  '(auth)/verify-email': stub('verify-email'),
  '(auth)/forgot-password': stub('forgot-password'),
  'reset-password': stub('reset-password'),
  'profile-setup': ProfileSetupStub,
  'name-setup': NameSetupStub,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('map'),
  '(tabs)/routes': stub('routes'),
  '(tabs)/explore': stub('explore'),
  '(tabs)/messages': stub('messages'),
  '(tabs)/profile': stub('profile'),
  notifications: stub('notifications'),
  settings: stub('settings'),
  'profile-edit': stub('profile-edit'),
  'place-new': stub('place-new'),
  altitude: stub('altitude'),
  'route-edit': stub('route-edit'),
  'journey-start': stub('journey-start'),
  'journey/index': stub('journey'),
  'journey/[id]': stub('journey-detail'),
  journeys: stub('journeys'),
  'location-sharing': stub('location-sharing'),
  'username-change': stub('username-change'),
  'profile-links': stub('profile-links'),
  verification: stub('verification'),
  'route/[id]': stub('route'),
  'route-pick': stub('route-pick'),
  compass: stub('compass'),
  'u/[username]': stub('user'),
  people: stub('people'),
  'post/[id]': stub('post'),
  'tag/[tag]': stub('tag'),
  'shared-route/[id]': stub('shared-route'),
  'chats-archived': stub('chats-archived'),
  'send-route': stub('send-route'),
  'post-edit': stub('post-edit'),
  'follow-requests': stub('follow-requests'),
  blocked: stub('blocked'),
  weather: stub('weather'),
  'sun-moon': stub('sun-moon'),
  emergency: stub('emergency'),
  'emergency-contacts': stub('emergency-contacts'),
  'sos-light': stub('sos-light'),
  submissions: stub('submissions'),
  feedback: stub('feedback'),
  'admin/index': stub('admin'),
  'auth/callback': CallbackStub,
  'legal/[doc]': stub('legal'),
  'legal-update': LegalUpdateStub,
  search: stub('search'),
  intro: IntroStub,
  tour: stub('tour'),
};

const fakeSession = { user: { id: 'u1', email: 'a@test.invalid' } } as never;

beforeEach(() => {
  // Real profile-setup no longer navigates after saving; the guards do it.
  ROUTE_AFTER_SAVE = undefined;
  mockProfileStore.setState({ state: { isPending: false, isError: false, error: null, data: null, refetch: () => undefined } });
  mockNameStore.setState({ state: { isPending: false, isError: false, error: null, data: { firstName: 'Ece', lastName: 'Y' }, refetch: () => undefined } });
  useAuthStore.setState({ initialized: true, session: null, recovery: false, pendingEmail: null, guest: false });
  useIntroStore.setState({ hydrated: true, seen: true });
  useLanguageStore.setState({ hydrated: true });
  mockLegalStore.setState({ state: { accept: [], notice: [] } });
});

describe('updated legal texts', () => {
  const signedIn = () => {
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
  };

  it('a changed text is shown before the app; accepting opens the map', async () => {
    signedIn();
    mockLegalStore.setState({ state: { accept: ['terms'], notice: [] } });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/legal-update');
    // Other screens stay closed, the texts and the emergency screen stay open.
    await act(async () => router.push('/settings'));
    expect(screen).not.toHavePathname('/settings');
    await act(async () => router.push('/legal/terms'));
    expect(await screen.findByText('legal')).toBeTruthy();
    await act(async () => router.push('/emergency'));
    expect(await screen.findByText('emergency')).toBeTruthy();
    await act(async () => router.back());
    await act(async () => router.back());
    await fireEvent.press(await screen.findByText('legal-update'));
    expect(await screen.findByText('map')).toBeTruthy();
  });

  it('a new privacy notice is shown too', async () => {
    signedIn();
    mockLegalStore.setState({ state: { accept: [], notice: ['privacy_notice'] } });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/legal-update');
  });

  it('when the records are not known yet (offline, no saved copy) the app is not blocked', async () => {
    signedIn();
    mockLegalStore.setState({ state: null });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('map')).toBeTruthy();
  });

  it('guests never see it, and the update screen is closed when nothing changed', async () => {
    mockLegalStore.setState({ state: { accept: ['terms'], notice: [] } });
    useAuthStore.setState({ guest: true });
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('map')).toBeTruthy();
    await act(async () => router.push('/legal-update'));
    expect(screen).not.toHavePathname('/legal-update');
  });
});

describe('auth deep link flow', () => {
  it('deep link → loading → profile setup → save → map', async () => {
    await renderRouter(routes, { initialUrl: '/auth/callback?code=abc' });
    await fireEvent.press(screen.getByText('callback'));
    await act(async () => mockProfileStore.setState((st) => ({ state: { ...st.state, isPending: false, data: null } })));
    expect(await screen.findByText('profile-setup')).toBeTruthy();
    await fireEvent.press(screen.getByText('profile-setup'));
    expect(await screen.findByText('map')).toBeTruthy();
  });
});

describe('first-launch intro', () => {
  it('waits for the saved flag, shows the intro once, then the welcome screen', async () => {
    useIntroStore.setState({ hydrated: false, seen: false });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.queryByText('intro')).toBeNull();
    expect(screen.queryByText('welcome')).toBeNull();
    await act(async () => useIntroStore.setState({ hydrated: true }));
    expect(await screen.findByText('intro')).toBeTruthy();
    await fireEvent.press(screen.getByText('intro'));
    expect(await screen.findByText('welcome')).toBeTruthy();
    expect(screen).toHavePathname('/welcome');
  });

  it('is not shown to signed-in users, and cannot be opened again once seen', async () => {
    useIntroStore.setState({ seen: false });
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/intro' });
    expect(await screen.findByText('map')).toBeTruthy();
  });

  it('signed-in users can replay it from settings', async () => {
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/' });
    await act(async () => router.push('/tour'));
    expect(await screen.findByText('tour')).toBeTruthy();
  });
});

describe('root navigation guards', () => {
  it('signed out users land on welcome', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('welcome')).toBeTruthy();
  });

  it('signed-in users without a profile land on profile setup', async () => {
    useAuthStore.setState({ session: fakeSession });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/profile-setup');
  });

  it('ready users land on the map tab', async () => {
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('map')).toBeTruthy();
  });

  it('the tab bar stays on pushed pages and its tabs go back to the tab', async () => {
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/' });
    await act(async () => router.push('/u/ayse'));
    expect(await screen.findByText('user')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
    await fireEvent.press(screen.getAllByRole('tab')[4]!);
    expect(screen).toHavePathname('/profile');
    await act(async () => router.push('/chat/x'));
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
  });

  it('a stale manual replace after saving does not loop', async () => {
    ROUTE_AFTER_SAVE = () => router.replace('/');
    useAuthStore.setState({ session: fakeSession });
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button'));
    expect(await screen.findByText('map')).toBeTruthy();
  });

  it('moves from profile setup to the map after saving (no redirect loop)', async () => {
    useAuthStore.setState({ session: fakeSession });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/profile-setup');
    await fireEvent.press(screen.getByRole('button'));
    expect(await screen.findByText('map')).toBeTruthy();
    expect(screen).toHavePathname('/');
  });

  it('older accounts without a name fill it in once, then reach the map', async () => {
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    mockNameStore.setState((s) => ({ state: { ...s.state, data: null } }));
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/name-setup');
    await fireEvent.press(screen.getByText('name-setup'));
    expect(await screen.findByText('map')).toBeTruthy();
  });

  it('signing out returns to welcome', async () => {
    useAuthStore.setState({ session: fakeSession });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/' });
    await act(async () => useAuthStore.setState({ session: null }));
    expect(await screen.findByText('welcome')).toBeTruthy();
  });

  it('guest: browsing opens the map; account-only screens send back to the map; ending guest mode shows welcome', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('welcome')).toBeTruthy();
    await act(async () => useAuthStore.getState().setGuest(true));
    expect(await screen.findByText('map')).toBeTruthy();
    expect(screen).toHavePathname('/');
    await act(async () => router.push('/compass'));
    expect(await screen.findByText('compass')).toBeTruthy();
    await act(async () => router.push('/notifications'));
    expect(screen).not.toHavePathname('/notifications');
    await act(async () => router.push('/search'));
    expect(screen).not.toHavePathname('/search');
    await act(async () => useAuthStore.getState().setGuest(false));
    expect(await screen.findByText('welcome')).toBeTruthy();
  });

  it('signing in from guest mode ends it', async () => {
    useAuthStore.setState({ guest: true });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('map')).toBeTruthy();
    await act(async () => useAuthStore.getState().setSession(fakeSession));
    expect(useAuthStore.getState().guest).toBe(false);
    expect(await screen.findByText('map')).toBeTruthy();
  });

  it('password recovery shows only the reset screen', async () => {
    useAuthStore.setState({ session: fakeSession, recovery: true });
    mockProfileStore.setState((s) => ({ state: { ...s.state, data: { id: 'u1' } } }));
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/reset-password');
  });
});


