// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '../../components/Toaster';
import { t } from '../../lib/i18n';
import { dismissToast, toast, useToasts } from '../../lib/toast';
import { renderPage, resetFake, tables } from '../../test/fakeSupabase';
import { Dashboard } from '../Dashboard';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));

const sub = (id: string, submitter: string | null) => ({
  id, name: id, subcategory: 'museum', status: 'pending_review', submitter_id: submitter, location: 'POINT(29 41)', created_at: '2026-12-01T00:00:00Z',
});

beforeEach(resetFake);
afterEach(() => {
  cleanup();
  // Leave the module-level toast queue empty for the next test.
  act(() => {
    for (let i = 1; i < 50; i++) dismissToast(i);
  });
});

const numOf = (label: string) => screen.getByText(label).closest('a')?.querySelector('.num')?.textContent;

describe('Dashboard', () => {
  it('splits bulk imports from user submissions like the side menu does', async () => {
    tables.place_submissions = [sub('a', null), sub('b', 'u1'), sub('c', 'u1')];
    renderPage(<Dashboard />);
    await waitFor(() => expect(numOf(t('web.nav.bulk'))).toBe('1'));
    expect(numOf(t('web.nav.submissions'))).toBe('2');
  });

  it('marks empty queues as zero and says nothing is waiting once everything has loaded', async () => {
    renderPage(<Dashboard />);
    expect(await screen.findByText(t('web.dashboard.allClear'))).toBeTruthy();
    expect(screen.getByText(t('web.nav.photos')).closest('a')?.className).toContain('zero');
  });

  it('does not claim "all clear" while something is waiting', async () => {
    tables.place_submissions = [sub('a', null)];
    renderPage(<Dashboard />);
    await waitFor(() => expect(numOf(t('web.nav.bulk'))).toBe('1'));
    expect(screen.queryByText(t('web.dashboard.allClear'))).toBeNull();
  });
});

describe('toasts', () => {
  it('shows a message, lets the user close it and keeps at most four', () => {
    function Probe() {
      return <span data-testid="n">{useToasts().length}</span>;
    }
    renderPage(
      <>
        <Toaster />
        <Probe />
      </>,
    );
    act(() => toast('Kaydedildi'));
    expect(screen.getByText('Kaydedildi')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(t('web.common.close')));
    expect(screen.queryByText('Kaydedildi')).toBeNull();
    act(() => {
      for (let i = 0; i < 6; i++) toast(`m${i}`);
    });
    expect(screen.getByTestId('n').textContent).toBe('4');
  });
});
