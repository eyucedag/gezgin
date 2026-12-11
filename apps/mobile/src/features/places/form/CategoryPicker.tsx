import { EXTRA_SUBCATEGORIES_MAX, activeCategories, subcategoriesOf } from '@gezgin/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Chip, Text } from '../../../components/ui';
import { useTheme } from '../../../theme';
import { ChipRow, Section } from './FormParts';

/**
 * Categories (several may be open) and their subcategories. The first chosen subcategory is the primary one (map icon).
 */
export function CategoryPicker({
  openCats,
  onToggleCat,
  chosen,
  onToggleSub,
  error,
}: {
  openCats: string[];
  onToggleCat: (slug: string) => void;
  chosen: string[];
  onToggleSub: (slug: string) => void;
  error?: string;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <>
      <Section title={tr('place.new.category')}>
        <Text variant="caption" tone="secondary">
          {tr('place.new.multiHint', { max: 1 + EXTRA_SUBCATEGORIES_MAX })}
        </Text>
        <ChipRow>
          {activeCategories().map((c) => (
            <Chip key={c.slug} label={tr(`categories.${c.slug}`)} selected={openCats.includes(c.slug)} onToggle={() => onToggleCat(c.slug)} />
          ))}
        </ChipRow>
      </Section>
      {openCats.length > 0 ? (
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
                      onToggle={() => onToggleSub(sc.slug)}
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
          {error ? (
            <Text variant="caption" tone="danger">
              {tr(error)}
            </Text>
          ) : null}
        </Section>
      ) : null}
    </>
  );
}
