import { zodResolver } from '@hookform/resolvers/zod';
import {
  OFFICIAL_SOURCE_KINDS,
  PLACE_LIMITS,
  SOURCE_KINDS,
  activeCategories,
  attributesFor,
  placeCreateSchema,
  subcategoriesOf,
  subcategoryBySlug,
  type PlaceCreateInput,
  type PlaceCreateOutput,
} from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField } from '../components/ui';
import { useCreatePlace, useIsAdmin } from '../features/places/api';
import { errorKey } from '../lib/errors';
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

/** Admin-only: add a real place directly to the map (no moderation queue). */
export default function NewPlace() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const isAdmin = useIsAdmin();
  const params = useLocalSearchParams<{ lng: string; lat: string }>();
  const lng = num(params.lng);
  const lat = num(params.lat);
  const create = useCreatePlace();
  const [category, setCategory] = useState<string | null>(null);

  const { control, handleSubmit, setValue, formState } = useForm<PlaceCreateInput, unknown, PlaceCreateOutput>({
    resolver: zodResolver(placeCreateSchema),
    defaultValues: {
      name: '',
      subcategory: '',
      description: '',
      lng,
      lat,
      sensitivity: 'public',
      attributes: {},
      sourceKind: 'site_visit',
      sourceName: '',
      sourceUrl: '',
    },
  });
  const subcategory = useWatch({ control, name: 'subcategory' });
  const sourceKind = useWatch({ control, name: 'sourceKind' });
  const attrDefs = useMemo(() => (subcategory ? attributesFor(subcategory) : []), [subcategory]);
  const fmt = useMemo(() => new Intl.NumberFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { maximumFractionDigits: 5 }), [i18n.language]);

  if (!isAdmin) return <InlineMessage tone="danger" text={tr('place.new.notAdmin')} />;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return <InlineMessage tone="danger" text={tr('errors.generic')} />;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
      router.back();
    } catch {
      // shown below via create.error
    }
  });

  return (
    <Screen>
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
        <ChipRow>
          {activeCategories().map((c) => (
            <Chip
              key={c.slug}
              label={tr(`categories.${c.slug}`)}
              selected={category === c.slug}
              onToggle={() => {
                setCategory(c.slug);
                setValue('subcategory', '');
                setValue('attributes', {});
              }}
            />
          ))}
        </ChipRow>
      </Section>

      {category ? (
        <Controller
          control={control}
          name="subcategory"
          render={({ field, fieldState }) => (
            <Section title={tr('place.new.subcategory')}>
              <ChipRow>
                {subcategoriesOf(category).map((s) => (
                  <Chip
                    key={s.slug}
                    label={tr(`subcategories.${s.slug}`)}
                    selected={field.value === s.slug}
                    onToggle={() => {
                      field.onChange(s.slug);
                      setValue('attributes', {});
                    }}
                  />
                ))}
              </ChipRow>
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
                  {attrDefs.map((d) => (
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
        name="sourceName"
        render={({ field, fieldState }) => (
          <TextField
            label={tr('place.new.sourceName')}
            hint={tr('place.new.sourceNameHint')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={PLACE_LIMITS.sourceNameMax}
            error={fieldState.error?.message}
          />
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

      {create.error ? <InlineMessage tone="danger" text={tr(errorKey(create.error))} /> : null}
      <Button
        label={tr('place.new.submit')}
        loading={formState.isSubmitting || create.isPending}
        disabled={!subcategoryBySlug(subcategory ?? '')}
        onPress={() => void onSubmit()}
      />
    </Screen>
  );
}
