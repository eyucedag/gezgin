import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, ErrorState, LoadingState } from '../../components/ui';
import { exchangeCode } from '../../features/auth/api';
import { useAuthStore } from '../../features/auth/authStore';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/**
 * Deep link target for email verification and password reset (PKCE).
 * gezgin://auth/callback?code=... or ?error=...&error_code=...
 */
export default function AuthCallback() {
  const th = useTheme();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ code?: string; error_code?: string; error?: string }>();
  const linkError =
    params.error || params.error_code || !params.code
      ? params.error_code
        ? errorKey({ code: params.error_code })
        : 'errors.linkInvalid'
      : null;
  const [exchangeError, setExchangeError] = useState<string | null>(null);
  const errKey = linkError ?? exchangeError;
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current || linkError || !params.code) return;
    handled.current = true;
    exchangeCode(params.code)
      .then(({ isRecovery }) => {
        if (isRecovery) useAuthStore.getState().setRecovery(true);
        router.replace('/');
      })
      .catch((e: unknown) => setExchangeError(errorKey(e)));
  }, [params.code, linkError]);

  if (!errKey) return <LoadingState label={t('auth.callback.working')} />;
  return (
    <View style={{ flex: 1, backgroundColor: th.colors.background }}>
      <ErrorState messageKey={errKey} />
      <View style={{ padding: th.spacing.md }}>
        <Button label={t('common.continue')} onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}
