import { describe, expect, it } from 'vitest';
import { personNameSchema, profileSetupSchema, publicDisplayName, signUpSchema, usernameSchema } from './schemas';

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
    consents: { terms: true, privacy_notice: true, cross_border_transfer: true },
  };
  it('accepts valid input', () => {
    expect(signUpSchema.safeParse(base).success).toBe(true);
  });
  it('requires all mandatory consents', () => {
    const r = signUpSchema.safeParse({ ...base, consents: { terms: true, privacy_notice: true } });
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
