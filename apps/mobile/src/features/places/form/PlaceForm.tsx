import { localeTag } from '../../../lib/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  OFFICIAL_SOURCE_KINDS,
  PLACE_LIMITS,
  SOURCE_KINDS,
  attributesForAll,
  EXTRA_SUBCATEGORIES_MAX,
  placeCreateSchema,
  subcategoryBySlug,
  type PlaceCreateInput,
  type PlaceCreateOutput,
} from '@gezgin/shared';
import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField, useUnsavedChanges } from '../../../components/ui';
import { errorKey } from '../../../lib/errors';
import { useDebouncedValue } from '../../../lib/useDebouncedValue';
import { useTheme } from '../../../theme';
import { PhotoTooLargeError, type PickedAsset } from '../../media/pickImage';
import { useSubmissionPhotos } from '../../photos/api';
import { useDuplicateCandidates, useResubmitPlace, useSubmitPlace, useUpdateSubmissionPhotos } from '../../submissions/api';
import { useCreatePlace, usePointArea } from '../api';
import { formatDistance } from '../geo';
import { AttributeFields } from './AttributeFields';
import { CategoryPicker } from './CategoryPicker';
import { ChipRow, Section } from './FormParts';
import { PhotoPicker } from './PhotoPicker';

export type PlaceFormMode = 'admin' | 'suggest' | 'fix';

/**
 * Add a place. Admins publish directly; everyone else sends a suggestion to the moderation queue.
 * In "fix" mode the submitter corrects a submission after "changes requested".
 */
export function PlaceForm({ mode, initial, submissionId, feedback }: { mode: PlaceFormMode; initial: PlaceCreateInput; submissionId?: string; feedback?: string | null }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const lng = initial.lng;
  const lat = initial.lat;
  const area = usePointArea(lat, lng);
  const create = useCreatePlace();
  const suggest = useSubmitPlace();
  const resubmit = useResubmitPlace();
  const active = mode === 'admin' ? create : mode === 'suggest' ? suggest : resubmit;
  // Categories whose subcategories are listed (several may be open; a place may sit in several).
  const [openCats, setOpenCats] = useState<string[]>(() => [
    ...new Set(
      [initial.subcategory, ...(initial.extraSubcategories ?? [])]
        .map((x) => subcategoryBySlug(x)?.category)
        .filter((c): c is NonNullable<typeof c> => !!c),
    ),
  ]);
  // Mandatory photos for new places (a fix keeps the photos already sent with the suggestion).
  const [photos, setPhotos] = useState<PickedAsset[]>([]);
  const needsPhotos = true;
  // A fix shows the photos already sent; the owner may remove some and add others.
  const sentPhotos = useSubmissionPhotos(mode === 'fix' ? (submissionId ?? null) : null);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const keptPhotos = (sentPhotos.data ?? []).filter((p) => !removedPhotoIds.includes(p.id));
  const updatePhotos = useUpdateSubmissionPhotos();
  const failure = active.error ?? (mode === 'fix' ? updatePhotos.error : null);

  const { control, handleSubmit, setValue, formState } = useForm<PlaceCreateInput, unknown, PlaceCreateOutput>({
    resolver: zodResolver(placeCreateSchema),
    defaultValues: initial,
  });
  const subcategory = useWatch({ control, name: 'subcategory' });
  const extraSubcategories = useWatch({ control, name: 'extraSubcategories' });
  const sourceKind = useWatch({ control, name: 'sourceKind' });
  // First chosen = primary (map icon); the rest are extras.
  const chosen = useMemo(() => (subcategory ? [subcategory, ...(extraSubcategories ?? [])] : []), [subcategory, extraSubcategories]);
  const attrDefs = useMemo(() => attributesForAll(chosen), [chosen]);
  const attributes = useWatch({ control, name: 'attributes' });
  const setChosen = (next: string[]) => {
    setValue('subcategory', next[0] ?? '', { shouldDirty: true, shouldValidate: formState.isSubmitted });
    setValue('extraSubcategories', next.slice(1), { shouldDirty: true });
    // Keep only the attributes the remaining subcategories still allow.
    const allowed = new Set(attributesForAll(next).map((d) => d.key));
    const kept = Object.fromEntries(Object.entries(attributes ?? {}).filter(([k]) => allowed.has(k)));
    setValue('attributes', kept, { shouldDirty: true });
  };
  const toggleSub = (slug: string) => {
    if (chosen.includes(slug)) setChosen(chosen.filter((x) => x !== slug));
    else if (chosen.length < 1 + EXTRA_SUBCATEGORIES_MAX) setChosen([...chosen, slug]);
  };
  const toggleCat = (slug: string) => {
    if (openCats.includes(slug)) {
      setOpenCats(openCats.filter((c) => c !== slug));
      setChosen(chosen.filter((x) => subcategoryBySlug(x)?.category !== slug));
    } else setOpenCats([...openCats, slug]);
  };
  const fmt = useMemo(() => new Intl.NumberFormat(localeTag(i18n.language), { maximumFractionDigits: 5 }), [i18n.language]);

  const name = useWatch({ control, name: 'name' });
  const debouncedName = useDebouncedValue(name, 500);
  const duplicates = useDuplicateCandidates(
    subcategory ? { lng, lat, subcategory, name: mode === 'fix' ? '' : debouncedName } : null,
  );
  const locale = localeTag(i18n.language);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (mode === 'admin') await create.mutateAsync({ values, photos });
      else if (mode === 'suggest') await suggest.mutateAsync({ values, photos });
      else if (submissionId) {
        if (photos.length > 0 || removedPhotoIds.length > 0) await updatePhotos.mutateAsync({ id: submissionId, add: photos, remove: removedPhotoIds });
        await resubmit.mutateAsync({ id: submissionId, values });
      }
      if (mode !== 'admin') Alert.alert(tr('place.new.moderationNote'));
      leave(() => router.back());
    } catch {
      // shown below via active.error
    }
  });

  const title = mode === 'admin' ? tr('place.new.title') : mode === 'suggest' ? tr('place.new.titleSuggest') : tr('place.new.titleFix');
  const submitKey = mode === 'admin' ? 'place.new.submit' : mode === 'suggest' ? 'place.new.submitSuggest' : 'place.new.submitFix';
  const leave = useUnsavedChanges({ dirty: formState.isDirty || photos.length > 0 || removedPhotoIds.length > 0, onSave: () => void onSubmit(), saveLabelKey: submitKey });
  const submitLabel = tr(submitKey);

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {mode !== 'admin' ? <InlineMessage tone="secondary" text={tr('place.new.moderationNote')} /> : null}
      {feedback ? <InlineMessage tone="danger" text={tr('place.new.feedbackFromAdmin', { feedback })} /> : null}
      <Text tone="secondary">{tr('place.new.coords', { lat: fmt.format(lat), lng: fmt.format(lng) })}</Text>
      {area.data && (area.data.province || area.data.district) ? (
        <Text tone="secondary">{tr('place.new.area', { province: area.data.province ?? '—', district: area.data.district ?? '—' })}</Text>
      ) : null}

      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label={tr('place.new.name')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={PLACE_LIMITS.nameMax}
            error={fieldState.error?.message}
          />
        )}
      />

      <CategoryPicker
        openCats={openCats}
        onToggleCat={toggleCat}
        chosen={chosen}
        onToggleSub={toggleSub}
        error={formState.errors.subcategory?.message}
      />

      {attrDefs.length > 0 ? (
        <Controller
          control={control}
          name="attributes"
          render={({ field, fieldState }) => (
            <AttributeFields
              defs={attrDefs}
              value={field.value ?? {}}
              onChange={field.onChange}
              sourceKind={sourceKind}
              error={fieldState.error ? Object.values(fieldState.error as Record<string, { message?: string }>)[0]?.message : undefined}
            />
          )}
        />
      ) : null}

      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            label={`${tr('place.new.description')} (${tr('common.optional')})`}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            multiline
            maxLength={PLACE_LIMITS.descriptionMax}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="sourceKind"
        render={({ field }) => (
          <Section title={tr('place.new.sourceKind')}>
            <ChipRow>
              {SOURCE_KINDS.filter((k) => k !== 'traveler').map((k) => (
                <Chip
                  key={k}
                  label={tr(`sourceKinds.${k}`)}
                  selected={field.value === k}
                  onToggle={() => {
                    field.onChange(k);
                    // Only official-only values (e.g. potable) must not survive a switch to a non-official source;
                    // everything else the user already marked stays.
                    if (!OFFICIAL_SOURCE_KINDS.includes(k)) {
                      const kept = Object.fromEntries(
                        Object.entries(attributes ?? {}).filter(([key, v]) => !attrDefs.find((d) => d.key === key)?.officialOnlyValues?.includes(String(v))),
                      );
                      setValue('attributes', kept, { shouldDirty: true });
                    }
                  }}
                />
              ))}
            </ChipRow>
          </Section>
        )}
      />

      <Controller
        control={control}
        name="sourceUrl"
        render={({ field, fieldState }) => (
          <TextField
            label={`${tr('place.new.sourceUrl')} (${tr('common.optional')})`}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={PLACE_LIMITS.urlMax}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="sensitivity"
        render={({ field }) => (
          <Section title={tr('place.new.sensitivity')}>
            <ChipRow>
              <Chip label={tr('place.new.sensitivityPublic')} selected={field.value === 'public'} onToggle={() => field.onChange('public')} />
              <Chip
                label={tr('place.new.sensitivityApproximate')}
                selected={field.value === 'approximate'}
                onToggle={() => field.onChange('approximate')}
              />
            </ChipRow>
          </Section>
        )}
      />

      {needsPhotos ? <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          existing={keptPhotos.map((p) => ({ id: p.id, uri: p.thumbUrl }))}
          onRemoveExisting={(id) => setRemovedPhotoIds((r) => [...r, id])}
        /> : null}

      {duplicates.data && duplicates.data.length > 0 ? (
        <View style={{ gap: t.spacing.xxs }}>
          <InlineMessage tone="danger" text={tr('place.new.duplicatesTitle')} />
          {duplicates.data.map((d) => (
            <Text key={d.id} tone="secondary">
              • {tr('place.new.duplicateItem', { name: d.name, distance: formatDistance(d.distance_m, locale) })}
            </Text>
          ))}
        </View>
      ) : null}
      {failure ? (
        <InlineMessage tone="danger" text={tr(failure instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(failure))} />
      ) : null}
      <Button
        label={submitLabel}
        loading={formState.isSubmitting || active.isPending || updatePhotos.isPending}
        disabled={!subcategoryBySlug(subcategory ?? '') || (needsPhotos && photos.length + keptPhotos.length < PLACE_LIMITS.photosMin)}
        onPress={() => void onSubmit()}
      />
    </Screen>
  );
}
