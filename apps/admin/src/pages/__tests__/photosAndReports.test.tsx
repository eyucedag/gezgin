// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, rpcData, rpcErrors, tables } from '../../test/fakeSupabase';
import { PhotoDetail, Photos } from '../Photos';
import { PlaceReportDetail } from '../PlaceReports';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));
vi.mock('../../components/MiniMap', () => ({ MiniMap: () => null }));

const photo = (over: Record<string, unknown> = {}) => ({
  id: 'p1', place_id: 'pl1', uploader_id: 'u1', status: 'pending', caption: 'Manzara', width: 800, height: 600,
  thumb_path: 'a/t.jpg', storage_path: 'a/f.jpg', created_at: '2026-12-01T00:00:00Z', ...over,
});

beforeEach(() => {
  resetFake();
  window.location.hash = '';
});
afterEach(cleanup);

describe('place photos', () => {
  it('lists pending photos by place name with signed thumbnails', async () => {
    tables.place_photos = [photo()];
    tables.places = [{ id: 'pl1', name: 'Şelale' }];
    renderPage(<Photos />);
    const btn = await screen.findByRole('button', { name: 'Şelale' });
    expect(btn.querySelector('img')?.getAttribute('src')).toBe('https://files.test/a/t.jpg');
  });

  it('rejecting needs a reason; approving sends the decision and returns to the queue', async () => {
    tables.place_photos = [photo()];
    renderPage(<PhotoDetail id="p1" />);
    fireEvent.click(await screen.findByText(t('admin.photoDetail.reject')));
    expect(screen.getByText(t('admin.photoDetail.reasonRequired'))).toBeTruthy();
    expect(rpcCalls().some(([n]) => n === 'admin_review_photo')).toBe(false);
    fireEvent.click(screen.getByText(t('admin.photoDetail.approve')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_review_photo', { p_photo_id: 'p1', p_approve: true, p_reason: undefined }]));
    await waitFor(() => expect(window.location.hash).toBe('#/photos'));
  });

  it('shows a decided photo without buttons', async () => {
    tables.place_photos = [photo({ status: 'approved' })];
    renderPage(<PhotoDetail id="p1" />);
    expect(await screen.findByText(t('admin.photoDetail.notAwaiting'))).toBeTruthy();
  });
});

describe('place reports', () => {
  const rep = { id: 'r1', place_id: 'pl1', reporter_id: 'u1', reason: 'closed', details: 'Kapanmış', status: 'open', created_at: '2026-12-01T00:00:00Z', places: { name: 'Şelale' } };

  it('resolves or dismisses an open report', async () => {
    tables.place_reports = [rep];
    renderPage(<PlaceReportDetail id="r1" />);
    fireEvent.click(await screen.findByText(t('admin.feedbackDetail.dismiss')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_set_place_report_status', { p_report_id: 'r1', p_status: 'dismissed' }]));
  });

  it('reopens a closed report and says when the place is gone', async () => {
    tables.place_reports = [{ ...rep, status: 'resolved' }];
    rpcData.place_detail = null;
    renderPage(<PlaceReportDetail id="r1" />);
    expect(await screen.findByText(t('admin.placeReports.placeGone'))).toBeTruthy();
    fireEvent.click(screen.getByText(t('admin.feedbackDetail.reopen')));
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_set_place_report_status', { p_report_id: 'r1', p_status: 'open' }]));
  });
});
