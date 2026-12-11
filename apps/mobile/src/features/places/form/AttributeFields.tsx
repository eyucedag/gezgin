import { OFFICIAL_SOURCE_KINDS, attributesForAll, type PlaceCreateInput } from '@gezgin/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Chip, Text, TextField } from '../../../components/ui';
import { useTheme } from '../../../theme';
import { isAmenity } from '../amenities';
import { ChipRow, Section } from './FormParts';

type AttrValue = string | boolean;

/** Amenity chips and per-subcategory attributes. Official-only values (e.g. potable) are hidden for non-official sources. */
export function AttributeFields({
  defs,
  value,
  onChange,
  sourceKind,
  error,
}: {
  defs: ReturnType<typeof attributesForAll>;
  value: Record<string, AttrValue>;
  onChange: (next: Record<string, AttrValue>) => void;
  sourceKind: PlaceCreateInput['sourceKind'];
  error?: string;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const set = (key: string, v: string | boolean | undefined) => {
    const next = { ...value };
    if (v === undefined || v === '') delete next[key];
    else next[key] = v;
    onChange(next);
  };
  return (
    <Section title={tr('place.new.attributes')}>
      <View style={{ gap: t.spacing.md }}>
        {defs.some((d) => isAmenity(d.key)) ? (
          <View style={{ gap: t.spacing.xxs }}>
            <Text variant="label" tone="secondary">
              {tr('amenities.pick')}
            </Text>
            <ChipRow>
              {defs
                .filter((d) => isAmenity(d.key))
                .map((d) => (
                  <Chip key={d.key} label={tr(`attributes.${d.key}.label`)} selected={value[d.key] === true} onToggle={() => set(d.key, value[d.key] === true ? undefined : true)} />
                ))}
            </ChipRow>
          </View>
        ) : null}
        {defs.filter((d) => !isAmenity(d.key)).map((d) => (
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
        {error ? (
          <Text variant="caption" tone="danger">
            {tr(error)}
          </Text>
        ) : null}
      </View>
    </Section>
  );
}
