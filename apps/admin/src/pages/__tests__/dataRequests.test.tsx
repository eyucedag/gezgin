// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { renderPage, resetFake, rpcCalls, rpcData, rpcErrors, tables } from '../../test/fakeSupabase';
import { DataRequests } from '../DataRequests';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));

const req = (over: Record<string, unknown> = {}) => ({
  id: 'r1', user_id: 'u1', kind: 'access', status: 'open', details: 'Verilerimi istiyorum', answer: null, answered_at: null,
  created_at: '2026-12-01T00:00:00Z', due_at: new Date(Date.now() + 5 * 86_400_000).toISOString(), ...over,
});

beforeEach(resetFake);
afterEach(cleanup);

describe('KVKK requests', () => {
  it('sends the trimmed answer; the button stays off while empty', async () => {
    tables.data_requests = [req()];
    rpcData.admin_usernames = [{ id: 'u1', username: 'ayse' }];
    renderPage(<DataRequests />);
    const send = (await screen.findByText(t('web.dataRequests.send'))) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(t('web.dataRequests.answerLabel')), { target: { value: '  Ekte gönderildi.  ' } });
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    await waitFor(() => expect(rpcCalls()).toContainEqual(['admin_answer_data_request', { p_id: 'r1', p_answer: 'Ekte gönderildi.' }]));
    expect(await screen.findByText(/ayse/)).toBeTruthy();
  });

  it('marks overdue requests and shows answered ones without a form', async () => {
    tables.data_requests = [
      req({ due_at: '2026-01-01T00:00:00Z' }),
      req({ id: 'r2', status: 'answered', answer: 'Belgeler gönderildi', answered_at: '2026-12-02T00:00:00Z' }),
    ];
    renderPage(<DataRequests />);
    expect(await screen.findByText(new RegExp(t('web.dataRequests.overdue', { date: '' }).trim().slice(0, 8)))).toBeTruthy();
    expect(screen.getByText(/Belgeler gönderildi/)).toBeTruthy();
    expect(screen.getAllByText(t('web.dataRequests.send'))).toHaveLength(1);
  });
});
