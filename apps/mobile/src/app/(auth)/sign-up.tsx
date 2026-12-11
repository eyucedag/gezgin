import { zodResolver } from '@hookform/resolvers/zod';
import { signUpSchema, type SignUpInput } from '@gezgin/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Checkbox, InlineMessage, Screen, Text, TextField } from '../../components/ui';
import { signUp } from '../../features/auth/api';
import { useAuthStore } from '../../features/auth/authStore';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

// The privacy notice is information, not consent: it is shown as a link and recorded as "informed" (KVKK).
const CONSENT_ROWS = [
  { key: 'terms', label: 'auth.signUp.consentTerms', doc: 'terms' },
  { key: 'age_confirmation', label: 'auth.signUp.consentAge', doc: null },
  { key: 'cross_border_transfer', label: 'auth.signUp.consentTransfer', doc: 'cross_border_transfer' },
] as const;

export default function SignUp() {
  const th = useTheme();
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '', passwordConfirm: '', consents: { privacy_notice: true } },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await signUp(values);
      useAuthStore.getState().setPendingEmail(values.email);
      router.replace('/verify-email');
    } catch (e) {
      setError(errorKey(e));
    }
  });

  return (
    <Screen>
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label={t('auth.signUp.email')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label={t('auth.signUp.password')}
            hint={t('auth.signUp.passwordHint')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            secureToggle
            autoComplete="new-password"
            textContentType="newPassword"
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="passwordConfirm"
        render={({ field, fieldState }) => (
          <TextField
            label={t('auth.signUp.passwordConfirm')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            secureToggle
            autoComplete="new-password"
            textContentType="newPassword"
            error={fieldState.error?.message}
          />
        )}
      />

      <Text variant="heading" accessibilityRole="header">
        {t('auth.signUp.consentsTitle')}
      </Text>
      <View>
        <Text tone="secondary">{t('auth.signUp.privacyInfo')}</Text>
        <Button
          variant="ghost"
          fullWidth={false}
          label={t('auth.signUp.readPrivacy')}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy_notice' } })}
        />
      </View>
      <Controller
        control={control}
        name="consents"
        render={({ field, fieldState }) => (
          <View style={{ gap: th.spacing.xs }}>
            {CONSENT_ROWS.map((row) => (
              <View key={row.key}>
                <Checkbox
                  label={t(row.label)}
                  checked={field.value[row.key] === true}
                  onChange={(checked) => field.onChange({ ...field.value, [row.key]: checked })}
                />
                {row.doc ? (
                  <Button
                    variant="ghost"
                    fullWidth={false}
                    label={t('auth.signUp.readDocument')}
                    onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: row.doc } })}
                  />
                ) : null}
              </View>
            ))}
            {fieldState.error?.message ? (
              <Text variant="caption" tone="danger">
                {t(fieldState.error.message)}
              </Text>
            ) : null}
          </View>
        )}
      />

      {error ? <InlineMessage tone="danger" text={t(error)} /> : null}
      <Button label={t('auth.signUp.submit')} loading={formState.isSubmitting} onPress={() => void onSubmit()} />
      <Button label={t('auth.signUp.haveAccount')} variant="ghost" onPress={() => router.replace('/sign-in')} />
    </Screen>
  );
}
