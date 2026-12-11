import type { NotificationRow } from '../api';
import { notificationParams } from '../api';
import { notificationTarget } from '../target';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

const row = (type: NotificationRow['type'], data: Record<string, unknown> = {}): NotificationRow =>
  ({ id: 'n1', type, data, read_at: null, created_at: '2026-12-11T10:00:00Z', user_id: 'u1' }) as unknown as NotificationRow;

describe('notification params', () => {
  it('turns data into plain strings, using the moderator note as feedback', () => {
    const p = notificationParams(row('verification_rejected', { note: 'Eksik bilgi', days: 7, closed: 3, post_id: 42 }));
    expect(p.feedback).toBe('Eksik bilgi');
    expect(p.days).toBe('7');
    expect(p.closed).toBe('3');
    expect(p.postId).toBe(''); // only strings are taken
  });

  it('prefers `feedback` over `note`', () => {
    expect(notificationParams(row('account_warning', { feedback: 'a', note: 'b' })).feedback).toBe('a');
  });
});

describe('notification target', () => {
  it('does not send account warnings or restrictions to an unrelated screen', () => {
    for (const type of ['account_warning', 'account_restricted', 'account_suspended', 'account_reinstated'] as const) {
      expect(notificationTarget(row(type))).toBeNull();
    }
  });

  it('opens the right screen for common notifications', () => {
    expect(notificationTarget(row('submission_approved'))).toBe('/submissions');
    expect(notificationTarget(row('new_follower', { username: 'gezgin1' }))).toEqual({ pathname: '/u/[username]', params: { username: 'gezgin1' } });
    expect(notificationTarget(row('new_comment', { post_id: 'p1' }))).toEqual({ pathname: '/post/[id]', params: { id: 'p1' } });
    expect(notificationTarget(row('route_starts_soon', { route_id: 'r1' }))).toEqual({ pathname: '/route/[id]', params: { id: 'r1' } });
    expect(notificationTarget(row('route_starts_soon'))).toBe('/routes');
    expect(notificationTarget(row('account_data_request_answered'))).toBe('/data-requests');
  });
});
