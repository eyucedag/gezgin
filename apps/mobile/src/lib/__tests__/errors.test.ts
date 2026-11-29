import { errorKey } from '../errors';

describe('errorKey', () => {
  it('maps known auth codes', () => {
    expect(errorKey({ code: 'invalid_credentials' })).toBe('errors.invalidCredentials');
    expect(errorKey({ code: 'email_not_confirmed' })).toBe('errors.emailNotConfirmed');
    expect(errorKey({ code: 'otp_expired' })).toBe('errors.linkInvalid');
    expect(errorKey({ status: 429 })).toBe('errors.rateLimited');
  });
  it('detects username unique violation', () => {
    expect(errorKey({ code: '23505', message: 'duplicate key value violates unique constraint "profiles_username_key"' })).toBe(
      'errors.usernameTaken',
    );
  });
  it('detects network failures', () => {
    expect(errorKey(new TypeError('Network request failed'))).toBe('errors.network');
  });
  it('never leaks raw messages', () => {
    expect(errorKey({ message: 'relation "secret_table" does not exist' })).toBe('errors.generic');
    expect(errorKey('weird')).toBe('errors.generic');
    expect(errorKey(null)).toBe('errors.generic');
  });
});
