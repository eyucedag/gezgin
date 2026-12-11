import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useStaffFactor, useVerifyStaffCode } from './mfa';

const ADMIN_SITE = 'https://eyucedag.github.io/gezgin/';

/** Asks for the authenticator code before the admin area (set-up happens once on the web admin site). */
export function StaffCodeScreen() {
  const { t: tr } = useTranslation();
  const factor = useStaffFactor(true);
  const verify = useVerifyStaffCode();
  const [code, setCode] = useState('');
  if (factor.isPending) return <LoadingState />;
  if (factor.isError) return <ErrorState messageKey={errorKey(factor.error)} onRetry={() => void factor.refetch()} />;
  if (!factor.data)
    return (
      <Screen>
        <Text variant="heading" accessibilityRole="header">
          {tr('admin.mfa.title')}
        </Text>
        <Text tone="secondary">{tr('admin.mfa.notEnrolled')}</Text>
        <Button label={tr('admin.mfa.openWeb')} variant="secondary" onPress={() => void Linking.openURL(ADMIN_SITE)} />
      </Screen>
    );
  const factorId = factor.data;
  return (
    <Screen>
      <Text variant="heading" accessibilityRole="header">
        {tr('admin.mfa.title')}
      </Text>
      <Text tone="secondary">{tr('admin.mfa.body')}</Text>
      <TextField
        label={tr('admin.mfa.code')}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      {verify.error ? <InlineMessage tone="danger" text={tr('admin.mfa.wrongCode')} /> : null}
      <Button label={tr('admin.mfa.submit')} disabled={code.length !== 6} loading={verify.isPending} onPress={() => verify.mutate({ factorId, code })} />
    </Screen>
  );
}
