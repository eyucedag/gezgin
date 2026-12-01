import { Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme';

/** Read-only star row (rounded to the nearest whole star). */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const t = useTheme();
  const full = Math.round(value);
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessible={false}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} color={t.colors.warning} fill={i <= full ? t.colors.warning : 'transparent'} />
      ))}
    </View>
  );
}

/** Star input: each star is its own 48 pt button. */
export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', gap: t.spacing.xs }} accessibilityRole="radiogroup" accessibilityLabel={tr('reviews.ratingLabel')}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable
          key={i}
          accessibilityRole="radio"
          accessibilityLabel={tr('reviews.stars', { count: i })}
          accessibilityState={{ checked: value === i }}
          onPress={() => onChange(i)}
          style={{ width: t.minTouchTarget, height: t.minTouchTarget, alignItems: 'center', justifyContent: 'center' }}
        >
          <Star size={34} color={t.colors.warning} fill={i <= value ? t.colors.warning : 'transparent'} />
        </Pressable>
      ))}
    </View>
  );
}
