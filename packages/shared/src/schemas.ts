import { z } from 'zod';
import {
  CONSENT_TYPES,
  INTERESTS,
  SKILLS,
  LANGUAGE_CODES,
  LIMITS,
  REQUIRED_CONSENTS,
  PROFILE_ACCENTS,
  RESERVED_USERNAME_PARTS,
  RESERVED_USERNAME_SKELETONS,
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
/** Same normalisation as private.username_skeleton in the database. */
export function usernameSkeleton(name: string): string {
  const map: Record<string, string> = { ı: 'i', İ: 'i', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g', '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a' };
  return [...name.toLowerCase()].map((ch) => (ch === '_' || ch === '.' || ch === '-' ? '' : (map[ch] ?? ch))).join('');
}

/** "admin"-like names in any spelling (adm1n, yönetici, gezgin_resmi …) cannot be registered. */
export function isReservedUsername(name: string): boolean {
  const lower = name.toLowerCase();
  if ((RESERVED_USERNAMES as readonly string[]).includes(lower)) return true;
  const k = usernameSkeleton(lower);
  return RESERVED_USERNAME_PARTS.some((p) => k.includes(p)) || (RESERVED_USERNAME_SKELETONS as readonly string[]).includes(k);
}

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
      .refine((s) => !isReservedUsername(s), 'validation.username.reserved'),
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

/** Any date typed as "GG.AA.YYYY" (also "-" or "/"). Empty = null. Output ISO "YYYY-MM-DD". */
export function parseDateInput(input: string): { ok: true; iso: string | null } | { ok: false; error: string } {
  const s = input.trim();
  if (s === '') return { ok: true, iso: null };
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s);
  if (!m) return { ok: false, error: 'validation.date.format' };
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d || y < 1900 || y > 2200) {
    return { ok: false, error: 'validation.date.format' };
  }
  return { ok: true, iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}

/**
 * Birth date typed as "GG.AA.YYYY" (no date-picker dependency). Empty = not given. Must be a real date and 18+.
 * Output: ISO "YYYY-MM-DD" or null.
 */
export function parseBirthDate(input: string, today = new Date()): { ok: true; iso: string | null } | { ok: false; error: string } {
  const r = parseDateInput(input);
  if (!r.ok) return { ok: false, error: 'validation.birthDate.format' };
  if (r.iso === null) return r;
  const [y, mo, d] = r.iso.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, mo - 1, d));
  const adult = new Date(Date.UTC(today.getUTCFullYear() - LIMITS.minAge, today.getUTCMonth(), today.getUTCDate()));
  if (date > adult) return { ok: false, error: 'validation.birthDate.tooYoung' };
  return { ok: true, iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}

/** ISO "YYYY-MM-DD" → "GG.AA.YYYY" for the form. */
export const formatBirthDate = (iso: string | null | undefined) => {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
};

export const profileSetupSchema = personNameSchema.extend({
  city: z.string().trim().max(LIMITS.cityMax, 'validation.city.tooLong').optional().default(''),
  birthDate: z
    .string()
    .optional()
    .default('')
    .superRefine((v, ctx) => {
      const r = parseBirthDate(v);
      if (!r.ok) ctx.addIssue({ code: 'custom', message: r.error });
    }),
  accent: z.enum(PROFILE_ACCENTS).default('forest'),
  username: usernameSchema,
  bio: z.string().trim().max(LIMITS.bioMax, 'validation.bio.tooLong').optional().default(''),
  travelStyles: z.array(z.enum(TRAVEL_STYLES)).min(1, 'validation.travelStyles.required'),
  languages: z.array(z.enum(LANGUAGE_CODES)).max(LIMITS.maxLanguages).default([]),
  interests: z.array(z.enum(INTERESTS)).max(LIMITS.maxInterests).default([]),
  skills: z.array(z.enum(SKILLS)).max(LIMITS.maxSkills).default([]),
  customSkills: z
    .array(
      z
        .string()
        .trim()
        .min(LIMITS.customSkillMin, 'validation.customSkill.tooShort')
        .max(LIMITS.customSkillMax, 'validation.customSkill.tooLong'),
    )
    .max(LIMITS.maxCustomSkills)
    .default([]),
});
export type ProfileSetupInput = z.input<typeof profileSetupSchema>;
export type ProfileSetupOutput = z.output<typeof profileSetupSchema>;

/**
 * Editing an existing profile: the username cannot be changed here (separate 10-day rule), so it is not
 * re-validated — older usernames that newer rules would refuse (e.g. "admin01") must not block saving.
 */
export const profileUpdateSchema = profileSetupSchema.extend({ username: z.string() });
