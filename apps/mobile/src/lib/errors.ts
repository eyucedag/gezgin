/**
 * Maps backend / network errors to i18n keys. Never show raw server messages to users.
 */
interface ErrorLike {
  code?: string | undefined;
  status?: number | undefined;
  message?: string | undefined;
  name?: string | undefined;
}

const asErrorLike = (e: unknown): ErrorLike => (typeof e === 'object' && e !== null ? (e as ErrorLike) : {});

export function errorKey(e: unknown): string {
  const err = asErrorLike(e);
  const code = err.code ?? '';
  const msg = (err.message ?? '').toLowerCase();

  if (code === 'invalid_credentials') return 'errors.invalidCredentials';
  if (code === 'email_not_confirmed') return 'errors.emailNotConfirmed';
  if (code === 'user_already_exists' || code === 'email_exists') return 'errors.userAlreadyExists';
  if (code === 'weak_password') return 'errors.weakPassword';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || err.status === 429)
    return 'errors.rateLimited';
  if (code === 'otp_expired' || code === 'flow_state_expired' || code === 'bad_code_verifier' || code === 'flow_state_not_found')
    return 'errors.linkInvalid';
  if (code === '23505' && msg.includes('username')) return 'errors.usernameTaken';
  if (code === '42501') return 'errors.forbidden';
  if (code === 'P0429') return 'errors.rateLimitedDaily';
  if (code === 'P0409') return 'errors.lockedByOther';
  if (code === 'P0410') return 'errors.usernameCooldown';
  if (code === 'P0403') return 'errors.restricted';
  if (err.name === 'AuthRetryableFetchError' || msg.includes('network request failed') || msg.includes('failed to fetch'))
    return 'errors.network';
  return 'errors.generic';
}
