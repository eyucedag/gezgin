import { z } from 'zod';
import {
  CONSENT_TYPES,
  INTERESTS,
  LANGUAGE_CODES,
  LIMITS,
  REQUIRED_CONSENTS,
  RESERVED_USERNAMES,
  TRAVEL_STYLES,
} from './constants';

/**
 * Validation messages are i18n keys (resolved in the app), never user-facing text.
 */

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'validation.required')
  .max(254, 'validation.email.invalid')
  .pipe(z.email('validation.email.invalid'));

export const passwordSchema = z
  .string()
  .min(LIMITS.passwordMin, 'validation.password.tooShort')
  .max(LIMITS.passwordMax, 'validation.password.tooLong');

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'validation.required'),
});
export type SignInInput = z.infer<typeof signInSchema>;

const consentsSchema = z
  .partialRecord(z.enum(CONSENT_TYPES), z.boolean())
  .refine((c) => REQUIRED_CONSENTS.every((k) => c[k] === true), {
    message: 'validation.consents.required',
  });

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
    consents: consentsSchema,
  })
  .refine((v) => v.password === v.passwordConfirm, {
    path: ['passwordConfirm'],
    message: 'validation.password.mismatch',
  });
export type SignUpInput = z.infer<typeof signUpSchema>;

export const resetRequestSchema = z.object({ email: emailSchema });
export type ResetRequestInput = z.infer<typeof resetRequestSchema>;

export const newPasswordSchema = z
  .object({ password: passwordSchema, passwordConfirm: z.string() })
  .refine((v) => v.password === v.passwordConfirm, {
    path: ['passwordConfirm'],
    message: 'validation.password.mismatch',
  });
export type NewPasswordInput = z.infer<typeof newPasswordSchema>;

/**
 * Usernames are ASCII only. Lowercasing uses the invariant locale on purpose:
 * Turkish 'I' must not become dotless 'ı' (which would then fail the pattern silently).
 */
export const usernameSchema = z
  .string()
  .trim()
  .transform((s) => s.toLowerCase())
  .pipe(
    z
      .string()
      .min(LIMITS.usernameMin, 'validation.username.tooShort')
      .max(LIMITS.usernameMax, 'validation.username.tooLong')
      .regex(/^[a-z0-9_.]+$/, 'validation.username.format')
      .refine((s) => !s.startsWith('.') && !s.endsWith('.') && !s.includes('..'), 'validation.username.format')
      .refine((s) => !(RESERVED_USERNAMES as readonly string[]).includes(s), 'validation.username.reserved'),
  );

/** Private first / last name (only the owner and admins see the full last name). */
export const personNameSchema = z.object({
  firstName: z.string().trim().min(1, 'validation.required').max(LIMITS.personNameMax, 'validation.personName.tooLong'),
  lastName: z.string().trim().min(1, 'validation.required').max(LIMITS.personNameMax, 'validation.personName.tooLong'),
});
export type PersonNameInput = z.input<typeof personNameSchema>;

/** Public name shown to others: "Ece Yücedağ" → "Ece Y." (same rule as the database). */
export function publicDisplayName(firstName: string, lastName: string): string {
  const first = firstName.trim().replace(/\s+/g, ' ');
  const initial = lastName.trim().charAt(0).toLocaleUpperCase('tr-TR');
  return `${first} ${initial}.`;
}

export const profileSetupSchema = personNameSchema.extend({
  username: usernameSchema,
  bio: z.string().trim().max(LIMITS.bioMax, 'validation.bio.tooLong').optional().default(''),
  travelStyles: z.array(z.enum(TRAVEL_STYLES)).min(1, 'validation.travelStyles.required'),
  languages: z.array(z.enum(LANGUAGE_CODES)).max(LIMITS.maxLanguages).default([]),
  interests: z.array(z.enum(INTERESTS)).max(LIMITS.maxInterests).default([]),
});
export type ProfileSetupInput = z.input<typeof profileSetupSchema>;
export type ProfileSetupOutput = z.output<typeof profileSetupSchema>;
