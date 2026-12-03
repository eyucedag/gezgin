import { router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, InlineMessage, Screen, Text } from '../../components/ui';
import { resendVerification } from '../../features/auth/api';
import { useAuthStore } from '../../features/auth/authStore';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

const RESEND_WAIT_S = 60;

export default function VerifyEmail() {
  const th = useTheme();
  const { t } = useTranslation();
  const email = useAuthStore((s) => s.pendingEmail);
  const [message, setMessage] = useState<{ tone: 'danger' | 'success'; key: string } | null>(null);
  const [sending, setSending] = useState(false);
  // Seconds until the link can be sent again (the server also rate-limits).
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const resend = async () => {
    if (!email) return;
    setSending(true);
    setMessage(null);
    try {
      await resendVerification(email);
      setMessage({ tone: 'success', key: 'auth.verify.resent' });
      setWait(RESEND_WAIT_S);
    } catch (e) {
      setMessage({ tone: 'danger', key: errorKey(e) });
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', paddingVertical: th.spacing.lg }}>
        <MailCheck size={56} color={th.colors.primary} />
      </View>
      <Text>{t('auth.verify.body', { email: email ?? '' })}</Text>
      {message ? <InlineMessage tone={message.tone} text={t(message.key)} /> : null}
      {email ? <Button
          label={wait > 0 ? t('auth.verify.resendIn', { s: wait }) : t('auth.verify.resend')}
          variant="secondary"
          loading={sending}
          disabled={wait > 0}
          onPress={resend}
        /> : null}
      <Button label={t('auth.verify.toSignIn')} variant="ghost" onPress={() => router.replace('/sign-in')} />
    </Screen>
  );
}
