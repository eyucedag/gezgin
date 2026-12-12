import '../../../lib/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import SignUp from '../../../app/(auth)/sign-up';
import Consents from '../../../app/consents';
import DataRequests from '../../../app/data-requests';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() } }));
const mockSignUp = jest.fn((_v: unknown) => Promise.resolve());
jest.mock('../../auth/api', () => ({ signUp: (v: unknown) => mockSignUp(v) }));
const mockSubmit = jest.fn();
const mockRecord = jest.fn();
jest.mock('../api', () => ({
  activeConsent: jest.requireActual('../api').activeConsent,
  useMyConsents: () => ({
    isPending: false,
    isError: false,
    data: [{ id: '1', consent_type: 'cross_border_transfer', version: '2026-11-draft', granted_at: '2026-12-01T10:00:00Z', revoked_at: null }],
  }),
  useRecordConsent: () => ({ mutate: mockRecord, isPending: false, error: null }),
  useMyDataRequests: () => ({
    isPending: false,
    isError: false,
    data: [{ id: 'r1', kind: 'erase', details: 'Fotoğraflarım silinsin', status: 'answered', answer: 'Silindi.', created_at: '2026-12-01T10:00:00Z', due_at: '2026-12-31T10:00:00Z', answered_at: '2026-12-02T10:00:00Z' }],
  }),
  useSubmitDataRequest: () => ({ mutate: mockSubmit, isPending: false, error: null }),
}));
jest.mock('../../account/api', () => ({
  useExportMyData: () => ({ mutate: jest.fn(), isPending: false, error: null }),
  useDeleteAccount: () => ({ mutate: jest.fn(), isPending: false, error: null }),
}));

const render = (ui: ReactElement) => rtlRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe('KVKK', () => {
  it('sign-up: the privacy notice is a link, the 18+ statement is required', async () => {
    await render(<SignUp />);
    expect(screen.queryByText("KVKK Aydınlatma Metni'ni okudum.")).toBeNull();
    expect(screen.getByText("Aydınlatma Metni'ni oku")).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'a@ornek.com');
    const pw = screen.getAllByLabelText(/Şifre/);
    for (const f of pw) await fireEvent.changeText(f, 'cokguvenli123');
    await fireEvent.press(screen.getByText("Kullanım Koşulları'nı okudum ve kabul ediyorum."));
    await fireEvent.press(screen.getByText(/yurt dışındaki sunucularda/));
    await fireEvent.press(screen.getByText('Hesap oluştur'));
    expect(await screen.findByText('Devam etmek için zorunlu onayları vermelisin.')).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('18 yaşını doldurdum.'));
    await fireEvent.press(screen.getByText('Hesap oluştur'));
    await screen.findByText('Hesap oluştur');
    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({ consents: { privacy_notice: true, terms: true, cross_border_transfer: true, age_confirmation: true } }),
    );
  });

  it('consents: shows dates and lets an older account add the 18+ statement', async () => {
    await render(<Consents />);
    expect(screen.getByText(/Verildi: .* metin sürümü 2026-11-draft/)).toBeTruthy();
    expect(screen.getByText('Rızamı geri çek')).toBeTruthy();
    await fireEvent.press(screen.getByText('18 yaşını doldurdum.'));
    expect(mockRecord).toHaveBeenCalledWith('age_confirmation');
  });

  it('data requests: sends a request and shows answers', async () => {
    await render(<DataRequests />);
    expect(screen.getByText('Silindi.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Düzeltme'));
    await fireEvent.changeText(screen.getByLabelText('Açıklama'), 'Şehir bilgim yanlış görünüyor.');
    await fireEvent.press(screen.getByText('Başvuruyu gönder'));
    expect(mockSubmit).toHaveBeenCalledWith({ kind: 'rectify', details: 'Şehir bilgim yanlış görünüyor.' }, expect.anything());
  });
});
