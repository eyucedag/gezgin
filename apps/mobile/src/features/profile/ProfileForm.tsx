import { zodResolver } from '@hookform/resolvers/zod';
import {
  INTERESTS,
  LANGUAGE_CODES,
  LIMITS,
  TRAVEL_STYLES,
  profileSetupSchema,
  usernameSchema,
  type ProfileSetupInput,
  type ProfileSetupOutput,
} from '@gezgin/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Avatar, Button, ChipGroup, InlineMessage, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useTheme } from '../../theme';
import { PhotoPermissionError, pickAndPrepareAvatar } from './avatar';
import { PhotoTooLargeError, avatarPublicUrl, isUsernameAvailable, useSaveProfile } from './api';

export interface ProfileFormProps {
  mode: 'create' | 'update';
  initial?: ProfileSetupInput & { avatarPath?: string | null };
  submitLabel: string;
  onSaved?: () => void;
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken';

export function ProfileForm({ mode, initial, submitLabel, onSaved }: ProfileFormProps) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const save = useSaveProfile(mode);
  const [avatarLocal, setAvatarLocal] = useState<string | null | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const { control, handleSubmit, setError, formState } = useForm<ProfileSetupInput, unknown, ProfileSetupOutput>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: initial ?? { username: '', firstName: '', lastName: '', bio: '', travelStyles: [], languages: ['tr'], interests: [] },
  });

  const username = useWatch({ control, name: 'username' });
  const firstName = useWatch({ control, name: 'firstName' });

  // Debounced availability check (create mode only; usernames are not editable afterwards).
  const parsedUsername = usernameSchema.safeParse(username);
  const normalized = parsedUsername.success ? parsedUsername.data : null;
  const debounced = useDebouncedValue(normalized, 400);
  const availability = useQuery({
    queryKey: ['username-available', debounced],
    enabled: mode === 'create' && debounced !== null && debounced === normalized,
    queryFn: () => isUsernameAvailable(debounced ?? ''),
    staleTime: 30_000,
  });
  const usernameStatus: UsernameStatus =
    mode !== 'create' || normalized === null || availability.isError
      ? 'idle'
      : debounced !== normalized || availability.isFetching
        ? 'checking'
        : availability.data === true
          ? 'available'
          : availability.data === false
            ? 'taken'
            : 'idle';

  const currentAvatarUri =
    avatarLocal === null ? null : (avatarLocal ?? avatarPublicUrl(initial?.avatarPath ?? null));

  const choosePhoto = async () => {
    setPhotoError(null);
    try {
      const img = await pickAndPrepareAvatar();
      if (img) setAvatarLocal(img.uri);
    } catch (e) {
      setPhotoError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    if (mode === 'create' && usernameStatus === 'taken') {
      setError('username', { message: 'errors.usernameTaken' });
      return;
    }
    try {
      await save.mutateAsync({ values, avatarLocalUri: avatarLocal });
      onSaved?.();
    } catch (e) {
      const key = e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e);
      if (key === 'errors.usernameTaken') setError('username', { message: key });
    }
  });

  const usernameStatusText =
    usernameStatus === 'checking'
      ? tr('profile.fields.usernameChecking')
      : usernameStatus === 'available'
        ? tr('profile.fields.usernameAvailable')
        : undefined;

  const submitError = save.error
    ? save.error instanceof PhotoTooLargeError
      ? 'errors.photoTooLarge'
      : errorKey(save.error)
    : null;

  return (
    <View style={{ gap: t.spacing.lg }}>
      <View style={{ alignItems: 'center', gap: t.spacing.sm }}>
        <Avatar uri={currentAvatarUri} name={firstName || username || '?'} size={96} />
        <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
          <Button
            variant="secondary"
            fullWidth={false}
            label={currentAvatarUri ? tr('profile.fields.avatarChange') : tr('profile.fields.avatarChoose')}
            onPress={choosePhoto}
          />
          {currentAvatarUri ? (
            <Button variant="ghost" fullWidth={false} label={tr('profile.fields.avatarRemove')} onPress={() => setAvatarLocal(null)} />
          ) : null}
        </View>
        {photoError ? <InlineMessage tone="danger" text={tr(photoError)} /> : null}
      </View>

      <Controller
        control={control}
        name="username"
        render={({ field, fieldState }) => (
          <TextField
            label={tr('profile.fields.username')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            editable={mode === 'create'}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            maxLength={LIMITS.usernameMax}
            hint={tr('profile.fields.usernameHint')}
            status={usernameStatusText}
            error={usernameStatus === 'taken' ? 'errors.usernameTaken' : fieldState.error?.message}
          />
        )}
      />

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

      <Controller
        control={control}
        name="travelStyles"
        render={({ field, fieldState }) => (
          <ChipGroup
            label={tr('profile.fields.travelStyles')}
            options={TRAVEL_STYLES}
            value={field.value}
            onChange={field.onChange}
            getLabel={(o) => tr(`travelStyles.${o}`)}
            error={fieldState.error?.message ? tr(fieldState.error.message) : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="languages"
        render={({ field }) => (
          <ChipGroup
            label={`${tr('profile.fields.languages')} (${tr('common.optional')})`}
            options={LANGUAGE_CODES}
            value={field.value ?? []}
            onChange={field.onChange}
            max={LIMITS.maxLanguages}
            getLabel={(o) => tr(`languages.${o}`)}
          />
        )}
      />

      <Controller
        control={control}
        name="interests"
        render={({ field }) => (
          <ChipGroup
            label={`${tr('profile.fields.interests')} (${tr('common.optional')})`}
            options={INTERESTS}
            value={field.value ?? []}
            onChange={field.onChange}
            max={LIMITS.maxInterests}
            getLabel={(o) => tr(`interests.${o}`)}
          />
        )}
      />

      <Controller
        control={control}
        name="bio"
        render={({ field, fieldState }) => (
          <TextField
            label={`${tr('profile.fields.bio')} (${tr('common.optional')})`}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            multiline
            maxLength={LIMITS.bioMax}
            error={fieldState.error?.message}
          />
        )}
      />

      {submitError && submitError !== 'errors.usernameTaken' ? <InlineMessage tone="danger" text={tr(submitError)} /> : null}
      <Button label={submitLabel} loading={formState.isSubmitting || save.isPending} onPress={() => void onSubmit()} />
    </View>
  );
}
