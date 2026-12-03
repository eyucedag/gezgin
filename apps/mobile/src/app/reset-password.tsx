import { Alert } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { newPasswordSchema, type NewPasswordInput } from '@gezgin/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button, InlineMessage, Screen, TextField } from '../components/ui';
import { signOut, updatePassword } from '../features/auth/api';
import { useAuthStore } from '../features/auth/authStore';
import { errorKey } from '../lib/errors';

export default function ResetPassword() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', passwordConfirm: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setError(null);
    try {
      await updatePassword(password);
      Alert.alert(t('auth.reset.done'));
      // Leaving recovery flips the route guards; the router moves on by itself.
      useAuthStore.getState().setRecovery(false);
    } catch (e) {
      setError(errorKey(e));
    }
  });

  return (
    <Screen>
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
            label={t('auth.reset.password')}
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
            label={t('auth.reset.passwordConfirm')}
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
      {error ? <InlineMessage tone="danger" text={t(error)} /> : null}
      <Button label={t('auth.reset.submit')} loading={formState.isSubmitting} onPress={() => void onSubmit()} />
      <Button label={t('common.cancel')} variant="ghost" onPress={() => void signOut()} />
    </Screen>
  );
}
