import { act } from '@testing-library/react-native';
import i18n, { localeTag } from '../../../lib/i18n';
import { resolveLanguage, useLanguageStore } from '../languageStore';

afterEach(async () => {
  await act(async () => useLanguageStore.getState().setPreference('system'));
});

describe('language store', () => {
  it('follows the phone language by default (Turkish in tests)', () => {
    expect(useLanguageStore.getState().preference).toBe('system');
    expect(resolveLanguage('system')).toBe('tr');
    expect(i18n.language).toBe('tr');
  });

  it('switches the app to English and back', async () => {
    await act(async () => useLanguageStore.getState().setPreference('en'));
    expect(i18n.language).toBe('en');
    expect(i18n.t('common.save')).toBe('Save');
    expect(localeTag()).toBe('en-GB');
    await act(async () => useLanguageStore.getState().setPreference('tr'));
    expect(i18n.t('common.save')).toBe('Kaydet');
    expect(localeTag()).toBe('tr-TR');
  });

  it('uses English plural forms', async () => {
    await act(async () => useLanguageStore.getState().setPreference('en'));
    expect(i18n.t('profile.counts.followers', { count: 1 })).toBe('1 follower');
    expect(i18n.t('profile.counts.followers', { count: 3 })).toBe('3 followers');
  });
});
