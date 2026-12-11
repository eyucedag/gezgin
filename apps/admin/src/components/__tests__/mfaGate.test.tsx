// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '../../lib/i18n';
import { mfa, renderPage, resetFake } from '../../test/fakeSupabase';
import { MfaGate } from '../MfaGate';

vi.mock('../../lib/supabase', () => import('../../test/fakeSupabase'));

const ok = <T,>(data: T) => ({ data, error: null });

beforeEach(resetFake);
afterEach(cleanup);

describe('two-step verification gate', () => {
  it('shows the admin site only for a two-step verified session', async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValue(ok({ currentLevel: 'aal2' }));
    renderPage(<MfaGate><p>gizli</p></MfaGate>);
    expect(await screen.findByText('gizli')).toBeTruthy();
  });

  it('asks for the 6-digit code; a wrong code shows an error, a right one opens the site', async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce(ok({ currentLevel: 'aal1' })).mockResolvedValueOnce(ok({ currentLevel: 'aal2' }));
    mfa.listFactors.mockResolvedValue(ok({ totp: [{ id: 'f1' }], all: [] }));
    mfa.challengeAndVerify.mockResolvedValueOnce({ data: null, error: { message: 'bad' } }).mockResolvedValueOnce(ok({}));
    renderPage(<MfaGate><p>gizli</p></MfaGate>);
    const input = await screen.findByLabelText(t('web.mfa.code'));
    const submit = screen.getByText(t('web.mfa.submit')) as HTMLButtonElement;
    fireEvent.change(input, { target: { value: '12a34' } });
    expect(submit.disabled).toBe(true);
    fireEvent.change(input, { target: { value: '123456' } });
    fireEvent.click(submit);
    expect(await screen.findByText(t('web.mfa.wrongCode'))).toBeTruthy();
    expect(screen.queryByText('gizli')).toBeNull();
    fireEvent.change(input, { target: { value: '654321' } });
    fireEvent.click(submit);
    expect(await screen.findByText('gizli')).toBeTruthy();
    expect(mfa.challengeAndVerify).toHaveBeenLastCalledWith({ factorId: 'f1', code: '654321' });
  });

  it('first time: removes an unfinished setup and shows a QR code to enrol', async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValue(ok({ currentLevel: 'aal1' }));
    mfa.listFactors.mockResolvedValue(ok({ totp: [], all: [{ id: 'old', status: 'unverified' }] }));
    mfa.enroll.mockResolvedValue(ok({ id: 'f2', totp: { qr_code: 'data:image/svg+xml;x', secret: 'SECRET123' } }));
    renderPage(<MfaGate><p>gizli</p></MfaGate>);
    expect(await screen.findByAltText(t('web.mfa.qrAlt'))).toBeTruthy();
    expect(screen.getByText('SECRET123')).toBeTruthy();
    expect(mfa.unenroll).toHaveBeenCalledWith({ factorId: 'old' });
    await waitFor(() => expect(mfa.enroll).toHaveBeenCalledTimes(1));
  });
});
