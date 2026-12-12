import { unregisterThisDevice } from '../push/push';
import { LEGAL_VERSIONS, type SignUpInput } from '@gezgin/shared';
import * as Linking from 'expo-linking';
import { requireSupabase } from '../../lib/supabase';

/** Deep link that Supabase redirects to from verification / reset emails. Must be allow-listed in Supabase Auth. */
export const authCallbackUrl = () => Linking.createURL('auth/callback');

export async function signIn(email: string, password: string) {
  const { error } = await requireSupabase().auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(input: SignUpInput) {
  const { data, error } = await requireSupabase().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: authCallbackUrl(),
      // Read by the DB trigger private.handle_new_auth_user() to store KVKK consents.
      data: { consents: input.consents, consents_version: LEGAL_VERSIONS.terms, consents_versions: LEGAL_VERSIONS },
    },
  });
  if (error) throw error;
  // When an email already exists Supabase returns a user with no identities (to avoid enumeration).
  return { needsVerification: data.session === null };
}

export async function resendVerification(email: string) {
  const { error } = await requireSupabase().auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: authCallbackUrl() },
  });
  if (error) throw error;
}

export async function requestPasswordReset(email: string) {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(email, { redirectTo: authCallbackUrl() });
  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { error } = await requireSupabase().auth.updateUser({ password });
  if (error) throw error;
}

export async function exchangeCode(code: string) {
  const { data, error } = await requireSupabase().auth.exchangeCodeForSession(code);
  if (error) throw error;
  // auth-js returns `redirectType` at runtime but does not declare it in this result type.
  const redirectType: unknown = 'redirectType' in data ? (data as { redirectType?: unknown }).redirectType : null;
  return { isRecovery: redirectType === 'recovery' };
}

export async function signOut() {
  // Stop this phone's notifications for the account first (best effort; signing out must not fail because of it).
  await unregisterThisDevice().catch(() => undefined);
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw error;
}
