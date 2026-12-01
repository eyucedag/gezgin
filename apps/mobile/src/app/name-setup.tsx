import { zodResolver } from '@hookform/resolvers/zod';
import { LIMITS, personNameSchema, type PersonNameInput } from '@gezgin/shared';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button, InlineMessage, Screen, Text, TextField } from '../components/ui';
import { signOut } from '../features/auth/api';
import { useSetMyName } from '../features/profile/api';
import { errorKey } from '../lib/errors';

/** Accounts created before first/last name became mandatory fill them in once (root guard sends them here). */
export default function NameSetup() {
  const { t: tr } = useTranslation();
  const save = useSetMyName();
  const { control, handleSubmit } = useForm<PersonNameInput>({
    resolver: zodResolver(personNameSchema),
    defaultValues: { firstName: '', lastName: '' },
  });
  const onSubmit = handleSubmit((v) => save.mutate({ firstName: v.firstName.trim(), lastName: v.lastName.trim() }));
  return (
    <Screen>
      <Text tone="secondary">{tr('profile.nameSetup.subtitle')}</Text>
      <Controller
        control={control}
        name="firstName"
        render={({ field, fieldState }) => (
          <TextField
            label={tr('profile.fields.firstName')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoComplete="name-given"
            textContentType="givenName"
            maxLength={LIMITS.personNameMax}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="lastName"
        render={({ field, fieldState }) => (
          <TextField
            label={tr('profile.fields.lastName')}
            hint={tr('profile.fields.nameHint')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoComplete="name-family"
            textContentType="familyName"
            maxLength={LIMITS.personNameMax}
            error={fieldState.error?.message}
          />
        )}
      />
      {save.error ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      <Button label={tr('profile.nameSetup.submit')} loading={save.isPending} onPress={() => void onSubmit()} />
      <Button label={tr('auth.signOut')} variant="ghost" onPress={() => void signOut()} />
    </Screen>
  );
}
