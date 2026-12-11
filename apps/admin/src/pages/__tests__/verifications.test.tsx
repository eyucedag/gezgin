// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, rpcData, rpcErrors, tables } from '../../test/fakeSupabase';
import { Verifications } from '../Verifications';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));

const app = { id: 'v1', user_id: 'u1', username: 'ayse', display_name: 'Ayşe', status: 'pending', note: 'Çok gezdim', stats_then: {}, stats_now: { account_days: 40 }, reviewer_note: null, created_at: '2026-12-01T00:00:00Z', reviewed_at: null };

beforeEach(resetFake);
afterEach(cleanup);

describe('verification applications', () => {
  it('approves and rejects with the reviewer note', async () => {
    rpcData.mod_verification_requests = [app];
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage(<Verifications />);
    await screen.findByText('Çok gezdim');
    fireEvent.change(screen.getByPlaceholderText(t('web.verifications.rejectHint')), { target: { value: ' az katkı ' } });
    fireEvent.click(screen.getByText(t('web.verifications.reject')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['mod_review_verification', { p_id: 'v1', p_approve: false, p_note: 'az katkı' }]));
    fireEvent.click(screen.getByText(t('web.verifications.approve')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['mod_review_verification', { p_id: 'v1', p_approve: true, p_note: 'az katkı' }]));
  });

  it('shows a decided application without buttons', async () => {
    rpcData.mod_verification_requests = [{ ...app, status: 'rejected', reviewer_note: 'Henüz erken' }];
    renderPage(<Verifications />);
    expect(await screen.findByText('Henüz erken')).toBeTruthy();
    expect(screen.queryByText(t('web.verifications.approve'))).toBeNull();
  });
});
