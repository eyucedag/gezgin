import { AMENITY_KEYS, EMERGENCY_KINDS, activeCategories, subcategoriesOf } from '@gezgin/shared';
import { ChevronLeft, ChevronRight, TriangleAlert, SlidersHorizontal, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, CountBadge, Text, cardShadow, floatShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { EMERGENCY_COLORS, categoryColor } from '../map/markers';
import { EmergencyKindIcon } from './CatalogIcon';
import { CatalogIcon } from './CatalogIcon';
import { useIsGuest } from '../auth/authStore';
import { AMENITY_CATEGORY, usePlaceFilters } from './filterStore';

const RAIL_BUTTON = 48;

/** Vertical category rail on the right edge; collapsible to keep the map uncluttered. */
export function CategoryRail({ top }: { top: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(true);
  const [picking, setPicking] = useState(false);
  const { categories, subcategories, amenities, emergency, toggleEmergency, toggleCategory, clear } = usePlaceFilters();
  const guest = useIsGuest();
  const hasFilter = categories.length > 0 || subcategories.length > 0 || amenities.length > 0 || emergency;
  const showAmenities = !guest && categories.includes(AMENITY_CATEGORY);

  const shadow = floatShadow;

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
            accessibilityLabel={tr('categories.emergency')}
            accessibilityHint={tr('filters.category', { name: tr('categories.emergency') })}
            accessibilityState={{ checked: emergency }}
            onPress={toggleEmergency}
            style={({ pressed }) => ({
              width: RAIL_BUTTON,
              height: RAIL_BUTTON,
              borderRadius: t.radius.button,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: emergency ? t.colors.danger : 'transparent',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <TriangleAlert size={24} color={emergency ? t.colors.onDanger : t.colors.danger} />
          </Pressable>
          {showAmenities ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={amenities.length > 0 ? tr('amenities.filterOpenWithCount', { count: amenities.length }) : tr('amenities.filterOpen')}
              onPress={() => setPicking(true)}
              style={({ pressed }) => ({
                width: RAIL_BUTTON,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: amenities.length > 0 ? t.colors.primary : 'transparent',
                borderTopWidth: 1,
                borderTopColor: t.colors.border,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <SlidersHorizontal size={20} color={amenities.length > 0 ? t.colors.textOnPrimary : t.colors.textSecondary} />
              <CountBadge count={amenities.length} style={{ position: 'absolute', top: 2, right: 2 }} />
            </Pressable>
          ) : null}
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
      <AmenityPicker visible={picking && showAmenities} onClose={() => setPicking(false)} />
    </View>
  );
}

/** Bottom sheet with the facilities as text choices (accommodation only). */
function AmenityPicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  const { amenities, toggleAmenity, clearAmenities } = usePlaceFilters();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel={tr('common.close')} style={{ flex: 1, backgroundColor: t.colors.scrim }} onPress={onClose} />
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: t.colors.surface,
          borderTopLeftRadius: t.radius.sheet,
          borderTopRightRadius: t.radius.sheet,
          padding: t.spacing.lg,
          paddingBottom: t.spacing.lg + insets.bottom,
          gap: t.spacing.md,
        }}
      >
        <Text variant="title" accessibilityRole="header">
          {tr('amenities.filterTitle')}
        </Text>
        <Text tone="secondary">{tr('amenities.filterHint')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {AMENITY_KEYS.map((k) => (
            <Chip key={k} label={tr(`attributes.${k}.label`)} selected={amenities.includes(k)} onToggle={() => toggleAmenity(k)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button label={tr('amenities.filterClear')} variant="ghost" disabled={amenities.length === 0} onPress={clearAmenities} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={tr('amenities.filterDone')} onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Horizontal subcategory chips for the selected categories. */
export function SubcategoryChips({ top }: { top: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { categories, subcategories, toggleSubcategory, emergency, emergencyKinds, toggleEmergencyKind } = usePlaceFilters();
  if (categories.length === 0 && !emergency) return null;
  const options = categories.flatMap((c) => subcategoriesOf(c));
  return (
    <View style={{ position: 'absolute', left: 0, right: RAIL_BUTTON + t.spacing.lg, top }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: t.spacing.sm, gap: t.spacing.xs }}>
        {options.map((s) => (
          <View key={s.slug} style={{ borderRadius: t.radius.chip, backgroundColor: t.colors.surfaceRaised }}>
            <Chip
              label={tr(`subcategories.${s.slug}`)}
              icon={<CatalogIcon subcategory={s.slug} size={16} color={categoryColor(s.category)} />}
              selected={subcategories.includes(s.slug)}
              onToggle={() => toggleSubcategory(s.slug)}
            />
          </View>
        ))}
        {/* 112-related kinds; none chosen = all shown. */}
        {emergency
          ? EMERGENCY_KINDS.map((k) => (
              <View key={k} style={{ borderRadius: t.radius.chip, backgroundColor: t.colors.surfaceRaised }}>
                <Chip
                  label={tr(`emergencyLayer.kinds.${k}`)}
                  icon={<EmergencyKindIcon kind={k} size={16} color={EMERGENCY_COLORS[k]} />}
                  selected={emergencyKinds.includes(k)}
                  onToggle={() => toggleEmergencyKind(k)}
                />
              </View>
            ))
          : null}
      </ScrollView>
    </View>
  );
}
