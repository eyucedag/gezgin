import '../../../lib/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { readFileSync } from 'fs';
import { join } from 'path';
import en from '../../../locales/en/translation.json';
import tr from '../../../locales/tr/translation.json';
import { safePath } from '../push';
import { PushSettings } from '../PushSettings';
import type { ProfileRow } from '../../../lib/database.types';

const mockPermission = { data: 'undetermined' as string };
const mockUpdate = jest.fn();
jest.mock('expo-notifications', () => ({}));
jest.mock('../push', () => ({ ...jest.requireActual('../push'), enablePush: jest.fn(() => Promise.resolve('granted')) }));
jest.mock('../usePush', () => ({ usePushPermission: () => mockPermission, useRefreshPushPermission: () => jest.fn() }));
jest.mock('../../places/api', () => ({ useHasAdminRole: () => false }));
jest.mock('../../profile/api', () => ({ useUpdatePrivacy: () => ({ mutate: mockUpdate, error: null }) }));

describe('push routing', () => {
  it('follows only known app routes from notification data', () => {
    expect(safePath({ path: '/chat/00000000-0000-4000-8000-0000000000c1' })).toBe('/chat/00000000-0000-4000-8000-0000000000c1');
    expect(safePath({ path: '/notifications' })).toBe('/notifications');
    expect(safePath({ path: 'https://evil.example' })).toBeNull();
    expect(safePath({ path: '/chat/../admin' })).toBeNull();
    expect(safePath(null)).toBeNull();
  });
});

describe('push templates', () => {
  it('the Edge Function texts are generated from the current translations (node scripts/gen-push-templates.mjs)', () => {
    const src = readFileSync(join(__dirname, '../../../../../../supabase/functions/push/templates.ts'), 'utf8');
    const json = src.slice(src.indexOf('= ') + 2, src.lastIndexOf(' as const'));
    const pick = (t: typeof tr | typeof en) => ({ types: t.notifications.types, feedbackKinds: t.feedback.kinds, weatherKinds: t.notifications.weatherKinds, push: t.push });
    expect(JSON.parse(json)).toEqual({ tr: pick(tr), en: pick(en) });
  });
});

describe('push settings', () => {
  const profile = { push_prefs: { comments: false }, push_show_preview: true } as unknown as ProfileRow;

  it('offers to turn on; categories reflect saved choices and save changes', async () => {
    mockPermission.data = 'undetermined';
    await render(<PushSettings profile={profile} />);
    expect(screen.getByText('Telefon bildirimlerini aç')).toBeTruthy();
    expect(screen.queryByText(/Yönetici işleri/)).toBeNull();
    await fireEvent.press(screen.getByText('Mesajlar ve mesaj istekleri'));
    expect(mockUpdate).toHaveBeenCalledWith({ push_prefs: { comments: false, messages: false } });
  });

  it('explains that Android Expo Go has no phone notifications', async () => {
    mockPermission.data = 'unsupported';
    await render(<PushSettings profile={profile} />);
    expect(screen.getByText(/Android, Expo Go/)).toBeTruthy();
    expect(screen.queryByText('Mesajlar ve mesaj istekleri')).toBeNull();
  });
});
