import i18n from '../../../lib/i18n';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { LEGAL_VERSIONS } from '@gezgin/shared';
import { router } from 'expo-router';
import { fake, renderWithQuery } from '../../../test/fakeSupabase';
import type { ConsentRow } from '../api';
import { LegalUpdateGate } from '../LegalUpdateGate';
import { pendingLegalUpdates } from '../legalUpdate';

jest.mock('../../../lib/supabase', () => require('../../../test/fakeSupabase').supabaseModule);
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);
const row = (consent_type: string, version: string, extra: Partial<ConsentRow> = {}): ConsentRow => ({
  id: `${consent_type}-${version}`, consent_type, version, granted_at: '2026-12-01T00:00:00Z', revoked_at: null, replaced_at: null, ...extra,
});
const v = { terms: 't2', privacy_notice: 'p2', cross_border_transfer: 'x2' };

describe('which legal texts changed', () => {
  it('nothing when the current versions are accepted', () => {
    expect(pendingLegalUpdates([row('terms', 't2'), row('privacy_notice', 'p2'), row('cross_border_transfer', 'x2')], v)).toEqual({ accept: [], notice: [] });
  });
  it('terms and transfer need acceptance; the privacy notice is only shown', () => {
    expect(pendingLegalUpdates([row('terms', 't1'), row('privacy_notice', 'p1'), row('cross_border_transfer', 'x2')], v)).toEqual({ accept: ['terms'], notice: ['privacy_notice'] });
  });
  it('replaced or withdrawn records do not count; a missing record counts as not accepted', () => {
    const rows = [row('terms', 't2', { replaced_at: '2026-12-02T00:00:00Z' }), row('privacy_notice', 'p2', { revoked_at: '2026-12-02T00:00:00Z' })];
    expect(pendingLegalUpdates(rows, v)).toEqual({ accept: ['terms', 'cross_border_transfer'], notice: ['privacy_notice'] });
  });
  it('with today\'s versions a fresh sign-up has nothing pending', () => {
    const rows = (['terms', 'privacy_notice', 'cross_border_transfer'] as const).map((k) => row(k, LEGAL_VERSIONS[k]));
    expect(pendingLegalUpdates(rows)).toEqual({ accept: [], notice: [] });
  });
});

describe('legal update screen', () => {
  beforeEach(() => {
    fake.reset();
    jest.clearAllMocks();
  });

  it('accepting sends the current version of every changed text', async () => {
    await renderWithQuery(<LegalUpdateGate updates={{ accept: ['terms'], notice: ['privacy_notice'] }} />);
    expect(screen.getByText(t('legalUpdate.title'))).toBeTruthy();
    expect(screen.getByText(t('legal.terms.title'))).toBeTruthy();
    expect(screen.getByText(t('legal.privacy_notice.title'))).toBeTruthy();
    await fireEvent.press(screen.getAllByText(t('auth.signUp.readDocument'))[0]!);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/legal/[doc]', params: { doc: 'terms' } });
    await fireEvent.press(screen.getByText(t('legalUpdate.accept')));
    await waitFor(() =>
      expect(fake.rpc).toHaveBeenCalledWith('accept_legal_updates', { p_versions: { terms: LEGAL_VERSIONS.terms, privacy_notice: LEGAL_VERSIONS.privacy_notice } }),
    );
  });

  it('those who do not accept can sign out, delete the account, or open emergency', async () => {
    await renderWithQuery(<LegalUpdateGate updates={{ accept: ['cross_border_transfer'], notice: [] }} />);
    expect(screen.getByText(t('auth.signOut'))).toBeTruthy();
    expect(screen.getByText(t('account.delete'))).toBeTruthy();
    await fireEvent.press(screen.getByText(t('emergency.open')));
    expect(router.push).toHaveBeenCalledWith('/emergency');
  });

  it('a new privacy notice only needs one tap and offers no sign-out', async () => {
    await renderWithQuery(<LegalUpdateGate updates={{ accept: [], notice: ['privacy_notice'] }} />);
    expect(screen.getByText(t('legalUpdate.noticeTitle'))).toBeTruthy();
    expect(screen.queryByText(t('auth.signOut'))).toBeNull();
    await fireEvent.press(screen.getByText(t('legalUpdate.ok')));
    await waitFor(() => expect(fake.rpc).toHaveBeenCalledWith('accept_legal_updates', { p_versions: { privacy_notice: LEGAL_VERSIONS.privacy_notice } }));
  });

  it('a failed save is shown', async () => {
    fake.rpcErrors.accept_legal_updates = { code: '42501', message: 'no' };
    await renderWithQuery(<LegalUpdateGate updates={{ accept: ['terms'], notice: [] }} />);
    await fireEvent.press(screen.getByText(t('legalUpdate.accept')));
    expect(await screen.findByText(t('errors.forbidden'))).toBeTruthy();
  });
});
