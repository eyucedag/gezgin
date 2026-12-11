import { describe, expect, it } from 'vitest';
import { formatBirthDate, isReservedUsername, parseBirthDate, personNameSchema, profileSetupSchema, publicDisplayName, signUpSchema, usernameSchema } from './schemas';

const firstMessage = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? undefined : r.error?.issues[0]?.message;

describe('usernameSchema', () => {
  it('normalizes to lowercase without Turkish dotless i', () => {
    expect(usernameSchema.parse('  GEZGIN_Ali ')).toBe('gezgin_ali');
  });
  it('rejects non-ASCII characters', () => {
    expect(firstMessage(usernameSchema.safeParse('çağrı'))).toBe('validation.username.format');
  });
  it('rejects reserved names, bad dots and lengths', () => {
    expect(firstMessage(usernameSchema.safeParse('Admin'))).toBe('validation.username.reserved');
    expect(firstMessage(usernameSchema.safeParse('.ali'))).toBe('validation.username.format');
    expect(firstMessage(usernameSchema.safeParse('a..b'))).toBe('validation.username.format');
    expect(firstMessage(usernameSchema.safeParse('ab'))).toBe('validation.username.tooShort');
    expect(firstMessage(usernameSchema.safeParse('a'.repeat(31)))).toBe('validation.username.tooLong');
  });
});

describe('signUpSchema', () => {
  const base = {
    email: 'gezgin@example.com',
    password: 'cokguvenli123',
    passwordConfirm: 'cokguvenli123',
    consents: { terms: true, privacy_notice: true, age_confirmation: true, cross_border_transfer: true },
  };
  it('accepts valid input', () => {
    expect(signUpSchema.safeParse(base).success).toBe(true);
  });
  it('requires all mandatory consents', () => {
    const r = signUpSchema.safeParse({ ...base, consents: { terms: true, privacy_notice: true, cross_border_transfer: true } });
    expect(firstMessage(r)).toBe('validation.consents.required');
  });
  it('rejects short and mismatched passwords', () => {
    expect(firstMessage(signUpSchema.safeParse({ ...base, password: 'kisa', passwordConfirm: 'kisa' }))).toBe(
      'validation.password.tooShort',
    );
    expect(firstMessage(signUpSchema.safeParse({ ...base, passwordConfirm: 'farkli12345' }))).toBe(
      'validation.password.mismatch',
    );
  });
  it('rejects invalid email', () => {
    expect(firstMessage(signUpSchema.safeParse({ ...base, email: 'gecersiz' }))).toBe('validation.email.invalid');
  });
});

describe('reserved usernames', () => {
  it('blocks admin-like names in any spelling, allows ordinary ones', () => {
    for (const bad of ['admin', 'adm1n_ali', 'yonetici.ece', 'gezgin_resmi', 'm0derator', 'destek', 'gezgin']) expect(isReservedUsername(bad)).toBe(true);
    for (const ok of ['gezgin_ali', 'ece.yucedag', 'dag_gezgini']) expect(isReservedUsername(ok)).toBe(false);
  });
});

describe('birth date', () => {
  const today = new Date(Date.UTC(2026, 11, 2));
  it('accepts empty and valid adult dates', () => {
    expect(parseBirthDate('', today)).toEqual({ ok: true, iso: null });
    expect(parseBirthDate('2.12.2008', today)).toEqual({ ok: true, iso: '2008-12-02' });
    expect(formatBirthDate('1990-05-01')).toBe('01.05.1990');
  });
  it('rejects impossible dates and under-18s', () => {
    expect(parseBirthDate('31.02.1990', today)).toEqual({ ok: false, error: 'validation.birthDate.format' });
    expect(parseBirthDate('1990-05-01', today)).toEqual({ ok: false, error: 'validation.birthDate.format' });
    expect(parseBirthDate('3.12.2008', today)).toEqual({ ok: false, error: 'validation.birthDate.tooYoung' });
  });
});

describe('names', () => {
  it('requires both first and last name', () => {
    expect(personNameSchema.safeParse({ firstName: 'Ece', lastName: ' ' }).success).toBe(false);
    expect(profileSetupSchema.safeParse({ username: 'ayse', firstName: '', lastName: 'Işık', travelStyles: ['tent'] }).success).toBe(false);
  });
  it('builds the public name with Turkish casing', () => {
    expect(publicDisplayName('Ece', 'yücedağ')).toBe('Ece Y.');
    expect(publicDisplayName(' Bora ', 'ince')).toBe('Bora İ.');
    expect(publicDisplayName('Ayşe', 'ışık')).toBe('Ayşe I.');
  });
});

describe('profileSetupSchema', () => {
  it('requires at least one travel style and applies defaults', () => {
    const ok = profileSetupSchema.parse({ username: 'ayse', firstName: 'Ayşe', lastName: 'Işık', travelStyles: ['tent'] });
    expect(ok).toMatchObject({ bio: '', languages: [], interests: [] });
    const bad = profileSetupSchema.safeParse({ username: 'ayse', firstName: 'Ayşe', lastName: 'Işık', travelStyles: [] });
    expect(firstMessage(bad)).toBe('validation.travelStyles.required');
  });
  it('rejects unknown enum values', () => {
    expect(
      profileSetupSchema.safeParse({ username: 'ayse', firstName: 'A', lastName: 'B', travelStyles: ['spaceship'] }).success,
    ).toBe(false);
  });
});
