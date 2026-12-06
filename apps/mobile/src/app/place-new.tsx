import { zodResolver } from '@hookform/resolvers/zod';
import {
  OFFICIAL_SOURCE_KINDS,
  PLACE_LIMITS,
  SOURCE_KINDS,
  activeCategories,
  attributesForAll,
  EXTRA_SUBCATEGORIES_MAX,
  placeCreateSchema,
  subcategoriesOf,
  subcategoryBySlug,
  type PlaceCreateInput,
  type PlaceCreateOutput,
} from '@gezgin/shared';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';
import { Button, Chip, InlineMessage, LoadingState, Screen, Text, TextField, useUnsavedChanges } from '../components/ui';
import { PhotoPermissionError, PhotoTooLargeError, pickImageAsset, type PickedAsset } from '../features/media/pickImage';
import { useCreatePlace, useIsAdmin } from '../features/places/api';
import { formatDistance } from '../features/places/geo';
import { useDuplicateCandidates, useResubmitPlace, useSubmission, useSubmitPlace } from '../features/submissions/api';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { errorKey } from '../lib/errors';
import { isAmenity } from '../features/places/amenities';
import { useTheme } from '../theme';

const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) ? n : NaN;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

function ChipRow({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>{children}</View>;
}

type Mode = 'admin' | 'suggest' | 'fix';

/**
 * Add a place. Admins publish directly; everyone else sends a suggestion to the moderation queue.
 * With `submissionId`, the submitter fixes a submission after "changes requested".
 */
export default function NewPlace() {
  const { t: tr } = useTranslation();
  const isAdmin = useIsAdmin();
  const params = useLocalSearchParams<{ lng?: string; lat?: string; name?: string; submissionId?: string }>();
  const submissionId = typeof params.submissionId === 'string' && params.submissionId ? params.submissionId : null;
  const submission = useSubmission(submissionId ?? '');

  if (submissionId) {
    if (submission.isPending) return <LoadingState />;
    const s = submission.data;
    if (!s || s.status !== 'changes_requested') return <InlineMessage tone="danger" text={tr('errors.forbidden')} />;
    return (
      <PlaceForm
        mode="fix"
        submissionId={s.id}
        feedback={s.reviewer_feedback}
        initial={{
          name: s.name,
          subcategory: s.subcategory,
          extraSubcategories: s.extra_subcategories,
          description: s.description,
          lng: s.lng,
          lat: s.lat,
          sensitivity: s.sensitivity === 'restricted' ? 'public' : s.sensitivity,
          attributes: s.attributes,
          sourceKind: s.source_kind as PlaceCreateInput['sourceKind'],
          sourceUrl: s.source_url ?? '',
        }}
      />
    );
  }

  const lng = num(params.lng);
  const lat = num(params.lat);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return <InlineMessage tone="danger" text={tr('errors.generic')} />;
  return (
    <PlaceForm
      mode={isAdmin ? 'admin' : 'suggest'}
      initial={{
        name: typeof params.name === 'string' ? params.name.slice(0, 120) : '',
        subcategory: '',
        extraSubcategories: [],
        description: '',
        lng,
        lat,
        sensitivity: 'public',
        attributes: {},
        sourceKind: isAdmin ? 'site_visit' : 'traveler',
        sourceUrl: '',
      }}
    />
  );
}

function PlaceForm({ mode, initial, submissionId, feedback }: { mode: Mode; initial: PlaceCreateInput; submissionId?: string; feedback?: string | null }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const lng = initial.lng;
  const lat = initial.lat;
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
  const [photoError, setPhotoError] = useState<string | null>(null);
  const needsPhotos = mode !== 'fix';
  const pickPhoto = async () => {
    setPhotoError(null);
    try {
      const asset = await pickImageAsset();
      if (asset) setPhotos((p) => [...p, asset].slice(0, PLACE_LIMITS.photosMax));
    } catch (e) {
      setPhotoError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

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
  const fmt = useMemo(() => new Intl.NumberFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { maximumFractionDigits: 5 }), [i18n.language]);

  const name = useWatch({ control, name: 'name' });
  const debouncedName = useDebouncedValue(name, 500);
  const duplicates = useDuplicateCandidates(
    subcategory ? { lng, lat, subcategory, name: mode === 'fix' ? '' : debouncedName } : null,
  );
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (mode === 'admin') await create.mutateAsync({ values, photos });
      else if (mode === 'suggest') await suggest.mutateAsync({ values, photos });
      else if (submissionId) await resubmit.mutateAsync({ id: submissionId, values });
      if (mode !== 'admin') Alert.alert(tr('place.new.moderationNote'));
      leave(() => router.back());
    } catch {
      // shown below via active.error
    }
  });

  const title = mode === 'admin' ? tr('place.new.title') : mode === 'suggest' ? tr('place.new.titleSuggest') : tr('place.new.titleFix');
  const submitKey = mode === 'admin' ? 'place.new.submit' : mode === 'suggest' ? 'place.new.submitSuggest' : 'place.new.submitFix';
  const leave = useUnsavedChanges({ dirty: formState.isDirty || photos.length > 0, onSave: () => void onSubmit(), saveLabelKey: submitKey });
  const submitLabel = tr(submitKey);

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {mode !== 'admin' ? <InlineMessage tone="secondary" text={tr('place.new.moderationNote')} /> : null}
      {feedback ? <InlineMessage tone="danger" text={tr('place.new.feedbackFromAdmin', { feedback })} /> : null}
      <Text tone="secondary">{tr('place.new.coords', { lat: fmt.format(lat), lng: fmt.format(lng) })}</Text>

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

      <Section title={tr('place.new.category')}>
        <Text variant="caption" tone="secondary">
          {tr('place.new.multiHint', { max: 1 + EXTRA_SUBCATEGORIES_MAX })}
        </Text>
        <ChipRow>
          {activeCategories().map((c) => (
            <Chip key={c.slug} label={tr(`categories.${c.slug}`)} selected={openCats.includes(c.slug)} onToggle={() => toggleCat(c.slug)} />
          ))}
        </ChipRow>
      </Section>

      {openCats.length > 0 ? (
        <Controller
          control={control}
          name="subcategory"
          render={({ fieldState }) => (
            <Section title={tr('place.new.subcategory')}>
              {activeCategories()
                .filter((c) => openCats.includes(c.slug))
                .map((c) => (
                  <View key={c.slug} style={{ gap: t.spacing.xxs }}>
                    {openCats.length > 1 ? (
                      <Text variant="label" tone="secondary">
                        {tr(`categories.${c.slug}`)}
                      </Text>
                    ) : null}
                    <ChipRow>
                      {subcategoriesOf(c.slug).map((sc) => (
                        <Chip
                          key={sc.slug}
                          label={
                            chosen[0] === sc.slug && chosen.length > 1
                              ? tr('place.new.primaryChip', { name: tr(`subcategories.${sc.slug}`) })
                              : tr(`subcategories.${sc.slug}`)
                          }
                          selected={chosen.includes(sc.slug)}
                          onToggle={() => toggleSub(sc.slug)}
                        />
                      ))}
                    </ChipRow>
                  </View>
                ))}
              {chosen.length > 1 ? (
                <Text variant="caption" tone="secondary">
                  {tr('place.new.primaryHint')}
                </Text>
              ) : null}
              {fieldState.error?.message ? (
                <Text variant="caption" tone="danger">
                  {tr(fieldState.error.message)}
                </Text>
              ) : null}
            </Section>
          )}
        />
      ) : null}

      {attrDefs.length > 0 ? (
        <Controller
          control={control}
          name="attributes"
          render={({ field, fieldState }) => {
            const value = field.value ?? {};
            const set = (key: string, v: string | boolean | undefined) => {
              const next = { ...value };
              if (v === undefined || v === '') delete next[key];
              else next[key] = v;
              field.onChange(next);
            };
            const attrError = fieldState.error ? Object.values(fieldState.error as Record<string, { message?: string }>)[0]?.message : undefined;
            return (
              <Section title={tr('place.new.attributes')}>
                <View style={{ gap: t.spacing.md }}>
                  {attrDefs.some((d) => isAmenity(d.key)) ? (
                    <View style={{ gap: t.spacing.xxs }}>
                      <Text variant="label" tone="secondary">
                        {tr('amenities.pick')}
                      </Text>
                      <ChipRow>
                        {attrDefs
                          .filter((d) => isAmenity(d.key))
                          .map((d) => (
                            <Chip key={d.key} label={tr(`attributes.${d.key}.label`)} selected={value[d.key] === true} onToggle={() => set(d.key, value[d.key] === true ? undefined : true)} />
                          ))}
                      </ChipRow>
                    </View>
                  ) : null}
                  {attrDefs.filter((d) => !isAmenity(d.key)).map((d) => (
                    <View key={d.key} style={{ gap: t.spacing.xxs }}>
                      {d.type === 'text' ? (
                        <TextField
                          label={tr(`attributes.${d.key}.label`)}
                          value={typeof value[d.key] === 'string' ? (value[d.key] as string) : ''}
                          onChangeText={(v) => set(d.key, v)}
                          maxLength={d.maxLength}
                        />
                      ) : (
                        <>
                          <Text variant="label" tone="secondary">
                            {tr(`attributes.${d.key}.label`)}
                          </Text>
                          <ChipRow>
                            {(d.type === 'boolean' ? ['true', 'false'] : (d.options ?? []))
                              .filter((o) => !(d.officialOnlyValues?.includes(o) && !OFFICIAL_SOURCE_KINDS.includes(sourceKind)))
                              .map((o) => {
                                const stored = d.type === 'boolean' ? o === 'true' : o;
                                return (
                                  <Chip
                                    key={o}
                                    label={tr(`attributes.${d.key}.options.${o}`)}
                                    selected={value[d.key] === stored}
                                    onToggle={() => set(d.key, value[d.key] === stored ? undefined : stored)}
                                  />
                                );
                              })}
                          </ChipRow>
                          {d.officialOnlyValues && !OFFICIAL_SOURCE_KINDS.includes(sourceKind) ? (
                            <Text variant="caption" tone="secondary">
                              {tr('place.new.officialHint')}
                            </Text>
                          ) : null}
                        </>
                      )}
                    </View>
                  ))}
                  {attrError ? (
                    <Text variant="caption" tone="danger">
                      {tr(attrError)}
                    </Text>
                  ) : null}
                </View>
              </Section>
            );
          }}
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
                    // Official-only values (e.g. potable) must not survive a switch to a non-official source.
                    if (!OFFICIAL_SOURCE_KINDS.includes(k)) setValue('attributes', {});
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

      {needsPhotos ? (
        <Section title={tr('place.new.photos')}>
          <Text variant="caption" tone="secondary">
            {tr('place.new.photosHint', { max: PLACE_LIMITS.photosMax })}
          </Text>
          <ChipRow>
            {photos.map((p, i) => (
              <Pressable
                key={`${p.uri}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={tr('place.new.photoRemove', { n: i + 1 })}
                onPress={() => setPhotos((all) => all.filter((_, j) => j !== i))}
              >
                <Image source={{ uri: p.uri }} style={{ width: 88, height: 88, borderRadius: t.radius.card }} contentFit="cover" />
                <View style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: t.colors.mediaControl, alignItems: 'center', justifyContent: 'center' }}>
                  <X size={16} color={t.colors.onMedia} />
                </View>
              </Pressable>
            ))}
          </ChipRow>
          {photos.length < PLACE_LIMITS.photosMax ? (
            <Button label={tr('place.new.photoAdd')} variant="secondary" onPress={() => void pickPhoto()} />
          ) : null}
          {photoError ? <InlineMessage tone="danger" text={tr(photoError)} /> : null}
        </Section>
      ) : null}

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
      {active.error ? (
        <InlineMessage tone="danger" text={tr(active.error instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(active.error))} />
      ) : null}
      <Button
        label={submitLabel}
        loading={formState.isSubmitting || active.isPending}
        disabled={!subcategoryBySlug(subcategory ?? '') || (needsPhotos && photos.length < PLACE_LIMITS.photosMin)}
        onPress={() => void onSubmit()}
      />
    </Screen>
  );
}
