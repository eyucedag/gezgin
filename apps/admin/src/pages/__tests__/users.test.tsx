// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, rpcData, rpcErrors, tables } from '../../test/fakeSupabase';
import { Users } from '../Users';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));

const user = (over: Record<string, unknown> = {}) => ({
  id: 'u1', username: 'ayse', display_name: 'Ayşe', created_at: '2026-01-01T00:00:00Z', roles: [], is_verified: false,
  deleted_at: null, suspended_at: null, restricted_until: null, ...over,
});

beforeEach(resetFake);
afterEach(cleanup);

const search = async (rows: unknown[]) => {
  rpcData.admin_find_users = rows;
  renderPage(<Users />);
  fireEvent.change(screen.getByLabelText(t('web.common.search')), { target: { value: ' ayse ' } });
  fireEvent.click(screen.getByRole('button', { name: t('web.common.search') }));
  await screen.findByText('Ayşe');
};

describe('people', () => {
  it('searches with the trimmed text', async () => {
    await search([user()]);
    expect(rpcCalls()).toContainEqual(['admin_find_users', { p_query: 'ayse' }]);
  });

  it('makes a moderator only after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await search([user()]);
    fireEvent.click(screen.getByText(t('web.users.makeModerator')));
    expect(rpcCalls().some(([n]) => n === 'assign_role')).toBe(false);
    fireEvent.click(screen.getByText(t('web.users.makeModerator')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['assign_role', { target_user: 'u1', new_role: 'moderator' }]));
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('removes the moderator role and the verified badge', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await search([user({ roles: ['moderator'], is_verified: true })]);
    fireEvent.click(screen.getByText(t('web.users.removeModerator')));
    fireEvent.click(screen.getByText(t('web.users.removeBadge')));
    await waitFor(() => {
      expect(rpcCalls()).toContainEqual(['revoke_role', { target_user: 'u1', old_role: 'moderator' }]);
      expect(rpcCalls()).toContainEqual(['mod_set_verified', { p_user: 'u1', p_verified: false, p_note: '' }]);
    });
  });

  it('reinstates a restricted account', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await search([user({ restricted_until: new Date(Date.now() + 86_400_000).toISOString() })]);
    fireEvent.click(screen.getByText(t('web.users.reinstate')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_reinstate_user', { p_user: 'u1' }]));
  });

  it('offers no actions on admins or deleted accounts', async () => {
    await search([user({ roles: ['admin'] }), user({ id: 'u2', display_name: 'Silinmiş', deleted_at: '2026-02-01T00:00:00Z' })]);
    expect(screen.queryByText(t('web.users.makeModerator'))).toBeNull();
    expect(screen.getByText(t('web.users.deleted'))).toBeTruthy();
  });

  it('shows a readable message when the server refuses', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    rpcErrors.assign_role = { code: '42501', message: 'denied' };
    await search([user()]);
    fireEvent.click(screen.getByText(t('web.users.makeModerator')));
    expect(await screen.findByText('Bu işlem için yetkin yok.')).toBeTruthy();
  });
});
