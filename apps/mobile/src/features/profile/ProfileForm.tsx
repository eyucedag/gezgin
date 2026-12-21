import { zodResolver } from '@hookform/resolvers/zod';
import { profileAccents } from '@gezgin/design-tokens';
import {
  INTERESTS,
  PROFILE_ACCENTS,
  LANGUAGE_CODES,
  SKILLS,
  LIMITS,
  TRAVEL_STYLE_CHOICES,
  profileSetupSchema,
  profileUpdateSchema,
  usernameSchema,
  type ProfileSetupInput,
  type ProfileSetupOutput,
} from '@gezgin/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm, useWatch, type Resolver } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import { Avatar, Button, ChipGroup, DateField, InlineMessage, Text, TextField, useSavedNotice, useUnsavedChanges } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useTheme } from '../../theme';
import { CustomSkillsField } from './CustomSkillsField';
import { PhotoPermissionError, pickAndPrepareAvatar, pickAndPrepareCover } from './avatar';
import { PhotoTooLargeError, avatarPublicUrl, isUsernameAvailable, useSaveProfile } from './api';

export interface ProfileFormProps {
  mode: 'create' | 'update';
  initial?: ProfileSetupInput & { avatarPath?: string | null; coverPath?: string | null };
  submitLabel: string;
  onSaved?: () => void;
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken';

/**
 * Validation for the profile form. Editing: only fields the user changed can block saving, and the username
 * (not editable here) is not re-checked against the new-account rules.
 */
export function profileResolver(mode: 'create' | 'update', initial: ProfileFormProps['initial']): Resolver<ProfileSetupInput, unknown, ProfileSetupOutput> {
  return async (values, ctx, opts) => {
    const result = await zodResolver(mode === 'create' ? profileSetupSchema : profileUpdateSchema)(values, ctx, opts);
    if (mode === 'create' || !initial || Object.keys(result.errors).length === 0) return result;
    const changed = (k: string) => JSON.stringify(values[k as keyof typeof values]) !== JSON.stringify(initial[k as keyof typeof initial]);
    const errors = Object.fromEntries(Object.entries(result.errors).filter(([k]) => changed(k)));
    if (Object.keys(errors).length > 0) return { values: {}, errors };
    // Only untouched fields failed: save with the submitted values (the save keeps old values it cannot parse).
    return { values: values as ProfileSetupOutput, errors: {} };
  };
}

export function ProfileForm({ mode, initial, submitLabel, onSaved }: ProfileFormProps) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const save = useSaveProfile(mode);
  const [avatarLocal, setAvatarLocal] = useState<string | null | undefined>(undefined);
  const [coverLocal, setCoverLocal] = useState<string | null | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  // Photo choices already saved while the screen stays open (edit mode); only newer changes count as unsaved.
  const [savedPhotos, setSavedPhotos] = useState<{ avatar: string | null | undefined; cover: string | null | undefined }>({ avatar: undefined, cover: undefined });

  const { control, handleSubmit, setError, formState, getValues, reset } = useForm<ProfileSetupInput, unknown, ProfileSetupOutput>({
    resolver: profileResolver(mode, initial),
    defaultValues: initial ?? {
      username: '',
      firstName: '',
      lastName: '',
      city: '',
      birthDate: '',
      accent: 'forest',
      bio: '',
      travelStyles: [],
      languages: ['tr'],
      interests: [],
      skills: [],
      customSkills: [],
    },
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

  const currentCoverUri = coverLocal === null ? null : (coverLocal ?? avatarPublicUrl(initial?.coverPath ?? null));
  const accent = useWatch({ control, name: 'accent' }) ?? 'forest';
  const chooseCover = async () => {
    setPhotoError(null);
    try {
      const img = await pickAndPrepareCover();
      if (img) setCoverLocal(img.uri);
    } catch (e) {
      setPhotoError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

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
      await save.mutateAsync({ values, avatarLocalUri: avatarLocal, coverLocalUri: coverLocal });
      if (mode === 'create') {
        leave(() => onSaved?.());
        return;
      }
      // Editing: stay on the screen, the saved values become the new baseline.
      reset(getValues());
      setSavedPhotos({ avatar: avatarLocal, cover: coverLocal });
      leave.afterSave(() => {
        markSaved();
        onSaved?.();
      });
    } catch (e) {
      const key = e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e);
      if (key === 'errors.usernameTaken') setError('username', { message: key });
    }
  });

  // Editing an existing profile: ask before leaving with unsaved changes (first setup cannot be left anyway).
  const dirty = mode === 'update' && (formState.isDirty || avatarLocal !== savedPhotos.avatar || coverLocal !== savedPhotos.cover);
  const leave = useUnsavedChanges({ dirty, onSave: () => void onSubmit() });
  const { notice, markSaved } = useSavedNotice(dirty);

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
      <View style={{ gap: t.spacing.xs }}>
        {currentCoverUri ? (
          <Image source={{ uri: currentCoverUri }} style={{ width: '100%', height: 120, borderRadius: t.radius.card }} contentFit="cover" />
        ) : (
          <View style={{ width: '100%', height: 72, borderRadius: t.radius.card, backgroundColor: profileAccents[accent] }} />
        )}
        <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
          <Button variant="secondary" fullWidth={false} label={currentCoverUri ? tr('profile.fields.coverChange') : tr('profile.fields.coverChoose')} onPress={() => void chooseCover()} />
          {currentCoverUri ? <Button variant="ghost" fullWidth={false} label={tr('profile.fields.coverRemove')} onPress={() => setCoverLocal(null)} /> : null}
        </View>
        <Controller
          control={control}
          name="accent"
          render={({ field }) => (
            <View style={{ gap: t.spacing.xxs }}>
              <Text variant="label" tone="secondary">
                {tr('profile.fields.accent')}
              </Text>
              <View style={{ flexDirection: 'row', gap: t.spacing.xs }} accessibilityRole="radiogroup">
                {PROFILE_ACCENTS.map((a) => (
                  <Pressable
                    key={a}
                    accessibilityRole="radio"
                    accessibilityLabel={tr(`profile.accents.${a}`)}
                    accessibilityState={{ checked: field.value === a }}
                    onPress={() => field.onChange(a)}
                    style={{ width: t.minTouchTarget, height: t.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: profileAccents[a],
                        borderWidth: field.value === a ? 3 : 0,
                        borderColor: t.colors.textPrimary,
                      }}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        />
      </View>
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
        name="city"
        render={({ field, fieldState }) => (
          <TextField
            label={`${tr('profile.fields.city')} (${tr('common.optional')})`}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoComplete="postal-address-locality"
            maxLength={LIMITS.cityMax}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="birthDate"
        render={({ field, fieldState }) => (
          <DateField
            label={`${tr('profile.fields.birthDate')} (${tr('common.optional')})`}
            hint={tr('profile.fields.birthDateHint')}
            value={field.value ?? ''}
            onChange={(v) => {
              field.onChange(v);
              field.onBlur();
            }}
            minYear={1920}
            maxYear={new Date().getFullYear() - LIMITS.minAge}
            defaultYear={1990}
            startOnYear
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
            options={TRAVEL_STYLE_CHOICES}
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

      {mode === 'update' ? (
        <View style={{ gap: t.spacing.sm }}>
          <Controller
            control={control}
            name="skills"
            render={({ field }) => (
              <ChipGroup
                label={`${tr('profile.fields.skills')} (${tr('common.optional')})`}
                options={SKILLS}
                value={field.value ?? []}
                onChange={field.onChange}
                max={LIMITS.maxSkills}
                getLabel={(o) => tr(`skills.${o}`)}
              />
            )}
          />
          <Text variant="caption" tone="secondary">
            {tr('profile.fields.skillsHint')}
          </Text>
          <Controller
            control={control}
            name="customSkills"
            render={({ field }) => <CustomSkillsField value={field.value ?? []} onChange={field.onChange} />}
          />
        </View>
      ) : null}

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
      {notice}
      <Button label={submitLabel} loading={formState.isSubmitting || save.isPending} onPress={() => void onSubmit()} />
    </View>
  );
}
