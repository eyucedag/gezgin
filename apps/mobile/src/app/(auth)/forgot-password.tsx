import { zodResolver } from '@hookform/resolvers/zod';
import { resetRequestSchema, type ResetRequestInput } from '@gezgin/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button, InlineMessage, Screen, Text, TextField } from '../../components/ui';
import { requestPasswordReset } from '../../features/auth/api';
import { errorKey } from '../../lib/errors';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [result, setResult] = useState<{ tone: 'danger' | 'success'; key: string } | null>(null);
  const { control, handleSubmit, formState } = useForm<ResetRequestInput>({
    resolver: zodResolver(resetRequestSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setResult(null);
    try {
      await requestPasswordReset(email);
      // Same message whether or not the account exists (no account enumeration).
      setResult({ tone: 'success', key: 'auth.forgot.sent' });
    } catch (e) {
      setResult({ tone: 'danger', key: errorKey(e) });
    }
  });

  return (
    <Screen>
      <Text tone="secondary">{t('auth.forgot.body')}</Text>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label={t('auth.signIn.email')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={fieldState.error?.message}
          />
        )}
      />
      {result ? <InlineMessage tone={result.tone} text={t(result.key)} /> : null}
      <Button label={t('auth.forgot.submit')} loading={formState.isSubmitting} onPress={() => void onSubmit()} />
    </Screen>
  );
}
