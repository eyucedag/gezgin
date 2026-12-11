// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, rpcData, rpcErrors, tables } from '../../test/fakeSupabase';
import { ContentReports } from '../ContentReports';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));

const report = (over: Record<string, unknown> = {}) => ({
  id: 'c1', target_kind: 'post', target_user_id: 'u9', target_username: 'kotu', target_name: null, reporter_username: 'ayse',
  reason: 'spam', details: null, snapshot: { body: 'Reklam metni' }, status: 'open', action: null, admin_note: null,
  created_at: '2026-12-01T00:00:00Z', open_reports_on_user: 1, target_restricted_until: null, target_suspended: false, ...over,
});

beforeEach(resetFake);
afterEach(cleanup);

describe('content reports', () => {
  it('restricts for 7 days with the note after confirmation', async () => {
    rpcData.admin_content_reports = [report()];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage(<ContentReports />);
    expect(await screen.findByText('Reklam metni')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(t('admin.contentReports.noteHint')), { target: { value: ' tekrar eden spam ' } });
    fireEvent.click(screen.getByText(t('admin.contentReports.restrictDays', { days: 7 })));
    expect(confirm).toHaveBeenCalledWith(t('admin.contentReports.confirm.restrict', { days: 7 }));
    await waitFor(() =>
      expect(rpcCalls()).toContainEqual(['admin_resolve_report', { p_id: 'c1', p_action: 'restrict', p_days: 7, p_note: 'tekrar eden spam' }]),
    );
  });

  it('does nothing when the confirmation is cancelled', async () => {
    rpcData.admin_content_reports = [report()];
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage(<ContentReports />);
    fireEvent.click(await screen.findByText(t('admin.contentReports.actions.suspend')));
    expect(rpcCalls().some(([n]) => n === 'admin_resolve_report')).toBe(false);
  });

  it('cannot hide a person (only content); can reinstate a suspended user', async () => {
    rpcData.admin_content_reports = [report({ target_kind: 'user', snapshot: { display_name: 'Kötü' }, target_suspended: true })];
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage(<ContentReports />);
    await screen.findByText('Kötü');
    expect(screen.queryByText(t('admin.contentReports.actions.hide'))).toBeNull();
    fireEvent.click(screen.getByText(t('admin.contentReports.reinstate')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_reinstate_user', { p_user: 'u9' }]));
  });

  it('switches the filter', async () => {
    rpcData.admin_content_reports = [];
    renderPage(<ContentReports />);
    fireEvent.click(screen.getByRole('tab', { name: t('admin.contentReports.filters.resolved') }));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_content_reports', { p_status: 'resolved' }]));
  });
});
