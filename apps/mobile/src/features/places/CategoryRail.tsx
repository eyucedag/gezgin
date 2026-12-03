import { AMENITY_KEYS, activeCategories, subcategoriesOf } from '@gezgin/shared';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { Chip, cardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { TRAVELER_BADGE_COLOR, categoryColor } from '../map/markers';
import { CatalogIcon } from './CatalogIcon';
import { useIsGuest } from '../auth/authStore';
import { AMENITY_ICON } from './amenities';
import { AMENITY_CATEGORY, usePlaceFilters } from './filterStore';

const RAIL_BUTTON = 48;

/** Vertical category rail on the right edge; collapsible to keep the map uncluttered. */
export function CategoryRail({ top }: { top: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(true);
  const { categories, subcategories, travelerOnly, amenities, toggleAmenity, toggleCategory, toggleTravelerOnly, clear } = usePlaceFilters();
  const guest = useIsGuest();
  const hasFilter = categories.length > 0 || subcategories.length > 0 || travelerOnly || amenities.length > 0;
  const showAmenities = !guest && categories.includes(AMENITY_CATEGORY);

  const shadow = { shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 };

  return (
    <View style={{ position: 'absolute', right: t.spacing.sm, top, alignItems: 'flex-end', gap: t.spacing.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? tr('filters.hide') : tr('filters.show')}
        onPress={() => setOpen((o) => !o)}
        style={[
          {
            width: RAIL_BUTTON,
            height: 32,
            borderRadius: t.radius.button,
            backgroundColor: t.colors.surfaceRaised,
            borderWidth: 1,
            borderColor: t.colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          },
          shadow,
        ]}
      >
        {open ? <ChevronRight size={20} color={t.colors.textPrimary} /> : <ChevronLeft size={20} color={t.colors.textPrimary} />}
      </Pressable>
      {open ? (
        <View
          style={[
            {
              backgroundColor: t.colors.surfaceRaised,
              borderRadius: t.radius.card,
              padding: t.spacing.xxs,
              gap: t.spacing.xxs, ...cardShadow(t.scheme) },
            shadow,
          ]}
        >
          {activeCategories().map((c) => {
            const selected = categories.includes(c.slug);
            const color = categoryColor(c.slug);
            return (
              <Pressable
                key={c.slug}
                accessibilityRole="checkbox"
                accessibilityLabel={tr(`categories.${c.slug}`)}
                accessibilityHint={tr('filters.category', { name: tr(`categories.${c.slug}`) })}
                accessibilityState={{ checked: selected }}
                onPress={() => toggleCategory(c.slug)}
                style={({ pressed }) => ({
                  width: RAIL_BUTTON,
                  height: RAIL_BUTTON,
                  borderRadius: t.radius.button,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? color : 'transparent',
                  borderWidth: 2,
                  borderColor: selected ? color : 'transparent',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <CatalogIcon category={c.slug} size={24} color={selected ? '#FFFFFF' : color} />
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={tr('filters.travelerDiscoveries')}
            accessibilityHint={tr('filters.travelerHint')}
            accessibilityState={{ checked: travelerOnly }}
            onPress={toggleTravelerOnly}
            style={({ pressed }) => ({
              width: RAIL_BUTTON,
              height: RAIL_BUTTON,
              borderRadius: t.radius.button,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: travelerOnly ? TRAVELER_BADGE_COLOR : 'transparent',
              borderTopWidth: 1,
              borderTopColor: t.colors.border,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Sparkles size={24} color={travelerOnly ? '#FFFFFF' : TRAVELER_BADGE_COLOR} />
          </Pressable>
          {showAmenities
            ? AMENITY_KEYS.map((k) => {
                const Icon = AMENITY_ICON[k];
                const on = amenities.includes(k);
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="switch"
                    accessibilityLabel={`${tr('amenities.filterTitle')}: ${tr(`attributes.${k}.label`)}`}
                    accessibilityState={{ checked: on }}
                    onPress={() => toggleAmenity(k)}
                    style={({ pressed }) => ({
                      width: RAIL_BUTTON,
                      height: 40,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on ? t.colors.primary : 'transparent',
                      borderTopWidth: 1,
                      borderTopColor: t.colors.border,
                      opacity: pressed ? 0.8 : 1,
                    })}
                  >
                    <Icon size={20} color={on ? '#FFFFFF' : t.colors.textSecondary} />
                  </Pressable>
                );
              })
            : null}
          {hasFilter ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('filters.clear')}
              onPress={clear}
              style={{ width: RAIL_BUTTON, height: 36, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderTopColor: t.colors.border }}
            >
              <X size={20} color={t.colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Horizontal subcategory chips for the selected categories. */
export function SubcategoryChips({ top }: { top: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { categories, subcategories, toggleSubcategory } = usePlaceFilters();
  if (categories.length === 0) return null;
  const options = categories.flatMap((c) => subcategoriesOf(c));
  return (
    <View style={{ position: 'absolute', left: 0, right: RAIL_BUTTON + t.spacing.lg, top }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: t.spacing.sm, gap: t.spacing.xs }}>
        {options.map((s) => (
          <View key={s.slug} style={{ borderRadius: t.radius.chip, backgroundColor: t.colors.surfaceRaised }}>
            <Chip label={tr(`subcategories.${s.slug}`)} selected={subcategories.includes(s.slug)} onToggle={() => toggleSubcategory(s.slug)} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
