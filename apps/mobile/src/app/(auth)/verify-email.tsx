import { router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, InlineMessage, Screen, Text } from '../../components/ui';
import { resendVerification } from '../../features/auth/api';
import { useAuthStore } from '../../features/auth/authStore';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

export default function VerifyEmail() {
  const th = useTheme();
  const { t } = useTranslation();
  const email = useAuthStore((s) => s.pendingEmail);
  const [message, setMessage] = useState<{ tone: 'danger' | 'success'; key: string } | null>(null);
  const [sending, setSending] = useState(false);

  const resend = async () => {
    if (!email) return;
    setSending(true);
    setMessage(null);
    try {
      await resendVerification(email);
      setMessage({ tone: 'success', key: 'auth.verify.resent' });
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
      {email ? <Button label={t('auth.verify.resend')} variant="secondary" loading={sending} onPress={resend} /> : null}
      <Button label={t('auth.verify.toSignIn')} variant="ghost" onPress={() => router.replace('/sign-in')} />
    </Screen>
  );
}
