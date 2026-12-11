import i18n from '../../../lib/i18n';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { ActionSheetIOS, Alert } from 'react-native';
import Blocked from '../../../app/blocked';
import FollowRequests from '../../../app/follow-requests';
import UserProfile from '../../../app/u/[username]';
import { fake, renderWithQuery } from '../../../test/fakeSupabase';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a), back: jest.fn() },
  useLocalSearchParams: () => ({ username: 'bora' }),
  // The header's menu is rendered inline so its actions can be pressed.
  Stack: { Screen: ({ options }: { options?: { headerRight?: () => ReactNode } }) => options?.headerRight?.() ?? null },
}));
jest.mock('../ProfileHeader', () => ({ ProfileHeader: () => null }));
jest.mock('../ProfileTabs', () => ({ ProfileTabs: () => null }));

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);
const id = '00000000-0000-4000-8000-00000000000b';
const view = (over: Record<string, unknown> = {}) => ({
  id, username: 'bora', display_name: 'Bora İ.', bio: '', avatar_path: null, cover_path: null, accent: 'forest', is_private: false,
  can_see: true, city: null, age: null, online: null, last_seen_at: null, travel_styles: null, languages: null, interests: null,
  created_at: '2026-12-01T10:00:00Z', follower_count: 2, following_count: 1, follow_status: null, follows_me: false, is_me: false,
  blocked_by_me: false, ...over,
});
/** Presses the button of the last Alert with the given text. */
const answerAlert = (alert: jest.SpyInstance, text: string) => {
  const buttons = alert.mock.calls.at(-1)?.[2] as { text: string; onPress?: () => void }[];
  buttons.find((b) => b.text === text)?.onPress?.();
};

beforeEach(() => {
  fake.reset();
  mockPush.mockReset();
});
afterEach(() => jest.restoreAllMocks());

describe('someone else\'s profile', () => {
  it('follows a public profile with one tap', async () => {
    fake.rpcData.profile_view = [view()];
    await renderWithQuery(<UserProfile />);
    await fireEvent.press(await screen.findByText(t('profile.follow')));
    await waitFor(() => expect(fake.calls()).toContainEqual(['follow_user', { p_target: id }]));
  });

  it('labels the button by follow state', async () => {
    fake.rpcData.profile_view = [view({ is_private: true, follows_me: true })];
    await renderWithQuery(<UserProfile />);
    expect(await screen.findByText(t('profile.requestFollow'))).toBeTruthy();
    expect(screen.getByText(t('profile.followsYou'))).toBeTruthy();
  });

  it('unfollowing asks first and warns about private profiles', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    fake.rpcData.profile_view = [view({ follow_status: 'accepted', is_private: true })];
    await renderWithQuery(<UserProfile />);
    await fireEvent.press(await screen.findByText(t('profile.unfollow')));
    expect(alert.mock.calls[0]?.[1]).toBe(t('profile.unfollowConfirmPrivate'));
    answerAlert(alert, t('common.cancel'));
    expect(fake.called('unfollow_user')).toBe(false);
    answerAlert(alert, t('profile.unfollow'));
    await waitFor(() => expect(fake.calls()).toContainEqual(['unfollow_user', { p_target: id }]));
  });

  it('blocks from the menu after confirmation', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    fake.rpcData.profile_view = [view()];
    // The iPhone menu (action sheet) picks the option with this label.
    jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((opts, cb) => cb(opts.options.indexOf(t('profile.block'))));
    await renderWithQuery(<UserProfile />);
    await screen.findByText(t('profile.follow'));
    await fireEvent.press(screen.getByLabelText(t('common.more')));
    answerAlert(alert, t('profile.block'));
    await waitFor(() => expect(fake.calls()).toContainEqual(['block_user', { p_target: id }]));
  });

  it('a blocked person shows only "unblock"', async () => {
    fake.rpcData.profile_view = [view({ blocked_by_me: true })];
    await renderWithQuery(<UserProfile />);
    await fireEvent.press(await screen.findByText(t('profile.unblock')));
    expect(screen.queryByText(t('profile.follow'))).toBeNull();
    await waitFor(() => expect(fake.calls()).toContainEqual(['unblock_user', { p_target: id }]));
  });

  it('my own profile offers editing instead of following', async () => {
    fake.rpcData.profile_view = [view({ is_me: true })];
    await renderWithQuery(<UserProfile />);
    await fireEvent.press(await screen.findByText(t('profile.editButton')));
    expect(mockPush).toHaveBeenCalledWith('/profile-edit');
  });

  it('shows "not found" for an unknown username', async () => {
    await renderWithQuery(<UserProfile />);
    expect(await screen.findByText(t('profile.notFound'))).toBeTruthy();
  });

  it('shows why following failed', async () => {
    fake.rpcData.profile_view = [view()];
    fake.rpcErrors.follow_user = { code: '42501', message: 'blocked' };
    await renderWithQuery(<UserProfile />);
    await fireEvent.press(await screen.findByText(t('profile.follow')));
    expect(await screen.findByText(t('errors.forbidden'))).toBeTruthy();
  });
});

describe('follow requests and blocked people', () => {
  const person = { id, username: 'bora', display_name: 'Bora İ.', avatar_path: null, is_private: false };

  it('accepts and declines follow requests', async () => {
    fake.rpcData.my_follow_requests = [person];
    await renderWithQuery(<FollowRequests />);
    await fireEvent.press(await screen.findByText(t('profile.requests.accept')));
    await waitFor(() => expect(fake.calls()).toContainEqual(['respond_follow', { p_follower: id, p_accept: true }]));
    await fireEvent.press(screen.getByText(t('profile.requests.decline')));
    await waitFor(() => expect(fake.calls()).toContainEqual(['respond_follow', { p_follower: id, p_accept: false }]));
  });

  it('shows an empty state without requests', async () => {
    fake.rpcData.my_follow_requests = [];
    await renderWithQuery(<FollowRequests />);
    expect(await screen.findByText(t('profile.requests.empty'))).toBeTruthy();
  });

  it('unblocks from the blocked list', async () => {
    fake.rpcData.my_blocked_people = [person];
    await renderWithQuery(<Blocked />);
    await fireEvent.press(await screen.findByText(t('profile.unblock')));
    await waitFor(() => expect(fake.calls()).toContainEqual(['unblock_user', { p_target: id }]));
    await act(() => new Promise((r) => setTimeout(r, 0)));
  });
});
