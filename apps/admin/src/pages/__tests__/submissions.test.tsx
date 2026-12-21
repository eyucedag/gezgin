// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, tables } from '../../test/fakeSupabase';
import { SubmissionDetail, Submissions } from '../Submissions';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));
vi.mock('../../components/MiniMap', () => ({ MiniMap: () => null }));

const row = (over: Record<string, unknown> = {}) => ({
  id: 's1',
  name: 'Göl kenarı kamp',
  subcategory: 'campsite',
  status: 'pending_review',
  location: 'POINT(30.5 40.1)',
  submitter_id: 'u1',
  created_at: '2026-12-01T10:00:00Z',
  description: 'Gölgeli',
  attributes: {},
  source_kind: 'personal_visit',
  source_name: null,
  source_url: null,
  sensitivity: 'exact',
  reviewer_feedback: null,
  locked_by: null,
  locked_until: null,
  ...over,
});

beforeEach(() => {
  resetFake();
  window.location.hash = '';
});
afterEach(cleanup);

describe('suggestion queue', () => {
  it('lists waiting suggestions and opens one', async () => {
    tables.place_submissions = [row()];
    renderPage(<Submissions status="pending" />);
    fireEvent.click(await screen.findByText('Göl kenarı kamp'));
    expect(window.location.hash).toBe('#/submission/s1');
  });

  it('bulk page: sorts by internet popularity, most read first', async () => {
    tables.place_submissions = [
      row({ id: 'p1', name: 'Sessiz', submitter_id: null, web_views: 0, osm_signals: 1 }),
      row({ id: 'p2', name: 'Ünlü', submitter_id: null, web_views: 5000, osm_signals: 3 }),
      row({ id: 'p3', name: 'Orta', submitter_id: null, web_views: 200, osm_signals: 2 }),
    ];
    renderPage(<Submissions status="bulk" />);
    fireEvent.click(await screen.findByText(t('web.fields.popularity')));
    expect(screen.getByText(t('web.fields.popularityViews', { n: (5000).toLocaleString('tr-TR') }))).toBeTruthy();
    const names = screen.getAllByRole('row').slice(1).map((r) => r.textContent ?? '');
    expect(names[0]).toContain('Ünlü');
    expect(names[1]).toContain('Orta');
    expect(names[2]).toContain('Sessiz');
  });

  it('bulk page: filters by popularity data', async () => {
    tables.place_submissions = [
      row({ id: 'q1', name: 'Sessiz', submitter_id: null, web_views: 0, osm_signals: 0 }),
      row({ id: 'q2', name: 'Ünlü', submitter_id: null, web_views: 5000, osm_signals: 3 }),
      row({ id: 'q3', name: 'Etiketli', submitter_id: null, web_views: 0, osm_signals: 2 }),
    ];
    renderPage(<Submissions status="bulk" />);
    await screen.findByText('Ünlü');
    const pick = (v: string) => fireEvent.change(screen.getByLabelText(t('web.filters.popularity')), { target: { value: v } });
    pick('views');
    expect(screen.queryByText('Sessiz')).toBeNull();
    expect(screen.queryByText('Etiketli')).toBeNull();
    expect(screen.getByText('Ünlü')).toBeTruthy();
    pick('signals');
    expect(screen.getByText('Etiketli')).toBeTruthy();
    expect(screen.queryByText('Ünlü')).toBeNull();
    pick('none');
    expect(screen.getByText('Sessiz')).toBeTruthy();
    expect(screen.queryByText('Etiketli')).toBeNull();
  });

  it('bulk page: selects several suggestions and rejects them after confirmation', async () => {
    tables.place_submissions = [row({ id: 'b1', name: 'Bir', submitter_id: null }), row({ id: 'b2', name: 'İki', submitter_id: null }), row({ id: 'b3', name: 'Üç', submitter_id: null })];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage(<Submissions status="bulk" />);
    fireEvent.click(await screen.findByLabelText(t('web.filters.selectRow', { name: 'Bir' })));
    fireEvent.click(screen.getByLabelText(t('web.filters.selectRow', { name: 'İki' })));
    expect(screen.getByText(t('web.filters.selectedCount', { count: 2 }))).toBeTruthy();
    fireEvent.click(screen.getByText(t('web.filters.bulkReject')));
    expect(confirm).toHaveBeenCalledWith(t('web.filters.bulkRejectConfirm', { count: 2 }));
    await waitFor(() => expect(rpcCalls().filter(([n]) => n === 'admin_review_submission')).toHaveLength(2));
    expect(rpcCalls()).toContainEqual(['admin_review_submission', { p_submission_id: 'b1', p_action: 'reject', p_feedback: t('web.filters.bulkRejectReason') }]);
    expect(rpcCalls().some(([, a]) => (a as { p_submission_id?: string }).p_submission_id === 'b3')).toBe(false);
    confirm.mockRestore();
  });

  it('bulk page: select all, and a cancelled confirmation rejects nothing', async () => {
    tables.place_submissions = [row({ id: 'b1', name: 'Bir', submitter_id: null }), row({ id: 'b2', name: 'İki', submitter_id: null })];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage(<Submissions status="bulk" />);
    fireEvent.click(await screen.findByLabelText(t('web.filters.selectAll')));
    expect(screen.getByText(t('web.filters.selectedCount', { count: 2 }))).toBeTruthy();
    fireEvent.click(screen.getByText(t('web.filters.bulkReject')));
    expect(rpcCalls().some(([n]) => n === 'admin_review_submission')).toBe(false);
    confirm.mockRestore();
  });

  it('detail of a bulk suggestion: removes its photo after confirmation, the suggestion stays', async () => {
    tables.place_submissions = [row({ id: 's1', submitter_id: null, status: 'pending_review' })];
    tables.place_photos = [{ id: 'p1', submission_id: 's1', place_id: null, storage_path: 'a.jpg', thumb_path: 'a_t.jpg', status: 'pending', match_unsure: false, created_at: '2026-12-16T10:00:00Z' }];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage(<SubmissionDetail id="s1" />);
    fireEvent.click(await screen.findByText(t('web.filters.removePhotos')));
    expect(confirm).toHaveBeenCalledWith(t('web.filters.removePhotosConfirmOne'));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_remove_submission_photos', { p_submission_ids: ['s1'] }]));
    expect(rpcCalls().some(([n]) => n === 'admin_review_submission')).toBe(false);
    confirm.mockRestore();
  });

  it('detail of an approved bulk place: the remove-photo button is offered', async () => {
    tables.place_submissions = [row({ id: 's2', submitter_id: null, status: 'approved' })];
    tables.place_photos = [{ id: 'p2', submission_id: 's2', place_id: 'pl1', storage_path: 'a.jpg', thumb_path: 'a_t.jpg', status: 'approved', match_unsure: false, created_at: '2026-12-16T10:00:00Z' }];
    renderPage(<SubmissionDetail id="s2" />);
    expect(await screen.findByText(t('web.filters.removePhotos'))).toBeTruthy();
  });

  it('detail of a user-submitted approved place: no remove-photo button', async () => {
    tables.place_submissions = [row({ id: 's3', submitter_id: 'u1', status: 'approved' })];
    tables.place_photos = [{ id: 'p3', submission_id: 's3', place_id: 'pl2', storage_path: 'a.jpg', thumb_path: 'a_t.jpg', status: 'approved', match_unsure: false, created_at: '2026-12-16T10:00:00Z' }];
    renderPage(<SubmissionDetail id="s3" />);
    await screen.findByText(t('place.new.photos'));
    expect(screen.queryByText(t('web.filters.removePhotos'))).toBeNull();
  });

  it('approved page: selects several and takes their places off the map after confirmation; rows without a place cannot be picked', async () => {
    tables.place_submissions = [
      row({ id: 'a1', name: 'Bir', status: 'approved', resulting_place_id: 'pl1' }),
      row({ id: 'a2', name: 'İki', status: 'approved', resulting_place_id: 'pl2' }),
      row({ id: 'a3', name: 'Üç', status: 'approved', resulting_place_id: 'pl3' }),
      row({ id: 'a4', name: 'Dört', status: 'approved', resulting_place_id: null }),
    ];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage(<Submissions status="approved" />);
    expect((await screen.findByLabelText(t('web.filters.selectRow', { name: 'Dört' }))) as HTMLInputElement).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByLabelText(t('web.filters.selectRow', { name: 'Bir' })));
    fireEvent.click(screen.getByLabelText(t('web.filters.selectRow', { name: 'İki' })));
    expect(screen.getByText(t('web.filters.selectedCount', { count: 2 }))).toBeTruthy();
    fireEvent.click(screen.getByText(t('web.filters.bulkArchive')));
    expect(confirm).toHaveBeenCalledWith(t('web.filters.bulkArchiveConfirm', { count: 2 }));
    await waitFor(() => expect(rpcCalls().filter(([n]) => n === 'admin_archive_place')).toHaveLength(2));
    expect(rpcCalls()).toContainEqual(['admin_archive_place', { place_id: 'pl1' }]);
    expect(rpcCalls().some(([, a]) => (a as { place_id?: string }).place_id === 'pl3')).toBe(false);
    expect(rpcCalls().some(([n]) => n === 'admin_review_submission')).toBe(false);
    confirm.mockRestore();
  });

  it('approved page: select all skips rows without a place, and a cancelled confirmation removes nothing', async () => {
    tables.place_submissions = [row({ id: 'a1', name: 'Bir', status: 'approved', resulting_place_id: 'pl1' }), row({ id: 'a4', name: 'Dört', status: 'approved', resulting_place_id: null })];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage(<Submissions status="approved" />);
    fireEvent.click(await screen.findByLabelText(t('web.filters.selectAll')));
    expect(screen.getByText(t('web.filters.selectedCount', { count: 1 }))).toBeTruthy();
    fireEvent.click(screen.getByText(t('web.filters.bulkArchive')));
    expect(rpcCalls().some(([n]) => n === 'admin_archive_place')).toBe(false);
    confirm.mockRestore();
  });

  it('approved page: permanently deletes the selection after confirmation and keeps the skipped ones selected', async () => {
    tables.place_submissions = [
      row({ id: 'a1', name: 'Bir', status: 'approved', resulting_place_id: 'pl1', submitter_id: null }),
      row({ id: 'a2', name: 'İki', status: 'approved', resulting_place_id: 'pl2', submitter_id: null }),
    ];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    renderPage(<Submissions status="approved" />);
    fireEvent.click(await screen.findByLabelText(t('web.filters.selectAll')));
    fireEvent.click(screen.getByText(t('web.filters.bulkDelete')));
    expect(confirm).toHaveBeenCalledWith(t('web.filters.bulkDeleteConfirm', { count: 2 }));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_delete_places', { p_place_ids: ['pl1', 'pl2'] }]));
    expect(rpcCalls().some(([n]) => n === 'admin_archive_place')).toBe(false);
    confirm.mockRestore();
    alert.mockRestore();
  });

  it('approved page: a cancelled delete confirmation deletes nothing', async () => {
    tables.place_submissions = [row({ id: 'a1', name: 'Bir', status: 'approved', resulting_place_id: 'pl1', submitter_id: null })];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage(<Submissions status="approved" />);
    fireEvent.click(await screen.findByLabelText(t('web.filters.selectRow', { name: 'Bir' })));
    fireEvent.click(screen.getByText(t('web.filters.bulkDelete')));
    expect(rpcCalls().some(([n]) => n === 'admin_delete_places')).toBe(false);
    confirm.mockRestore();
  });

  it('the normal queue has no selection boxes', async () => {
    tables.place_submissions = [row()];
    renderPage(<Submissions status="pending" />);
    await screen.findByText('Göl kenarı kamp');
    expect(screen.queryByLabelText(t('web.filters.selectAll'))).toBeNull();
  });

  it('shows the empty state', async () => {
    tables.place_submissions = [];
    renderPage(<Submissions status="pending" />);
    expect(await screen.findByText(t('admin.queueEmpty'))).toBeTruthy();
  });
});

describe('suggestion review', () => {
  it('claims a newly opened suggestion so two admins do not review it at once', async () => {
    tables.place_submissions = [row()];
    renderPage(<SubmissionDetail id="s1" />);
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_claim_submission', { p_submission_id: 's1' }]));
  });

  it('rejecting needs a note; with a note the decision is sent', async () => {
    tables.place_submissions = [row({ status: 'in_review', locked_by: 'me' })];
    renderPage(<SubmissionDetail id="s1" />);
    // The detail page was opened from a list of ours: after the decision the user returns to it (position kept).
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    fireEvent.click(await screen.findByText(t('admin.detail.reject')));
    expect(screen.getAllByText(t('admin.detail.feedbackRequired')).length).toBeGreaterThan(1);
    expect(rpcCalls().some(([n]) => n === 'admin_review_submission')).toBe(false);

    fireEvent.change(screen.getByLabelText(t('admin.detail.feedbackLabel')), { target: { value: '  Konum yanlış  ' } });
    fireEvent.click(screen.getByText(t('admin.detail.reject')));
    await waitFor(() =>
      expect(rpcCalls()).toContainEqual(['admin_review_submission', { p_submission_id: 's1', p_action: 'reject', p_feedback: 'Konum yanlış' }]),
    );
    await waitFor(() => expect(back).toHaveBeenCalledOnce());
    back.mockRestore();
  });

  it('approving asks for confirmation first', async () => {
    tables.place_submissions = [row({ status: 'in_review', locked_by: 'me' })];
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    renderPage(<SubmissionDetail id="s1" />);
    fireEvent.click(await screen.findByText(t('admin.detail.approve')));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(rpcCalls().some(([n]) => n === 'admin_review_submission')).toBe(false);
    fireEvent.click(screen.getByText(t('admin.detail.approve')));
    await waitFor(() =>
      expect(rpcCalls()).toContainEqual(['admin_review_submission', { p_submission_id: 's1', p_action: 'approve', p_feedback: undefined }]),
    );
  });

  it('warns that another admin is reviewing but still allows a decision', async () => {
    tables.place_submissions = [row({ status: 'in_review', locked_by: 'other', locked_until: new Date(Date.now() + 600_000).toISOString() })];
    renderPage(<SubmissionDetail id="s1" />);
    expect(await screen.findByText(t('admin.lockedByOther'))).toBeTruthy();
    expect(screen.getByText(t('admin.detail.approve'))).toBeTruthy();
  });

  it('lets an admin edit a waiting suggestion', async () => {
    tables.place_submissions = [row({ status: 'in_review', locked_by: 'me', name: 'Eski ad' })];
    renderPage(<SubmissionDetail id="s1" />);
    fireEvent.click(await screen.findByText(t('web.edit.open')));
    fireEvent.change(screen.getByLabelText(t('place.new.name')), { target: { value: 'Yeni ad' } });
    fireEvent.click(screen.getByText(t('web.edit.save')));
    await waitFor(() => expect(rpcCalls().some(([n, a]) => n === 'admin_update_submission' && (a as { p_name: string }).p_name === 'Yeni ad')).toBe(true));
  });

  it('lets an admin edit approved and changes-requested suggestions', async () => {
    tables.place_submissions = [row({ status: 'changes_requested' })];
    const first = renderPage(<SubmissionDetail id="s1" />);
    expect(await screen.findByText(t('web.edit.open'))).toBeTruthy();
    first.unmount();
    tables.place_submissions = [row({ status: 'approved', resulting_place_id: 'p1' })];
    renderPage(<SubmissionDetail id="s1" />);
    expect(await screen.findByText(t('web.edit.open'))).toBeTruthy();
    expect(screen.getByText(t('web.edit.remove'))).toBeTruthy();
  });

  it('shows a decided suggestion without decision buttons', async () => {
    tables.place_submissions = [row({ status: 'approved' })];
    renderPage(<SubmissionDetail id="s1" />);
    expect(await screen.findByText(t('admin.detail.notAwaiting'))).toBeTruthy();
    expect(screen.queryByText(t('admin.detail.reject'))).toBeNull();
    expect(rpcCalls().some(([n]) => n === 'admin_claim_submission')).toBe(false);
  });
});
