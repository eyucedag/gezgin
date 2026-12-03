import { zodResolver } from '@hookform/resolvers/zod';
import { signInSchema, type SignInInput } from '@gezgin/shared';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button, InlineMessage, Screen, TextField } from '../../components/ui';
import { signIn } from '../../features/auth/api';
import { useAuthStore } from '../../features/auth/authStore';
import { errorKey } from '../../lib/errors';

export default function SignIn() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { control, handleSubmit, formState, getValues } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      await signIn(email, password);
    } catch (e) {
      const key = errorKey(e);
      if (key === 'errors.emailNotConfirmed') {
        useAuthStore.getState().setPendingEmail(getValues('email').trim());
        router.replace('/verify-email');
        return;
      }
      setError(key);
    }
  });

  return (
    <Screen>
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
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label={t('auth.signIn.password')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            secureToggle
            autoComplete="current-password"
            textContentType="password"
            inputRef={passwordRef}
            returnKeyType="go"
            error={fieldState.error?.message}
            onSubmitEditing={() => void onSubmit()}
          />
        )}
      />
      {error ? <InlineMessage tone="danger" text={t(error)} /> : null}
      <Button label={t('auth.signIn.submit')} loading={formState.isSubmitting} onPress={() => void onSubmit()} />
      <Button label={t('auth.signIn.forgot')} variant="ghost" onPress={() => router.push('/forgot-password')} />
      <Button label={t('auth.signIn.noAccount')} variant="ghost" onPress={() => router.replace('/sign-up')} />
    </Screen>
  );
}
