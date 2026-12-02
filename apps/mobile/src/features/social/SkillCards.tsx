import type { Skill } from '@gezgin/shared';
import {
  Bike,
  Camera,
  Car,
  Compass,
  CookingPot,
  Fish,
  Flag,
  Hammer,
  HeartPulse,
  Leaf,
  Mountain,
  MountainSnow,
  Sailboat,
  Scissors,
  Ship,
  Sparkles,
  Tent,
  Waves,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';
import type { ProfileSkills } from './api';

const ICONS: Record<Skill, LucideIcon> = {
  first_aid: HeartPulse,
  bicycle_repair: Bike,
  motorcycle_repair: Wrench,
  car_repair: Car,
  navigation: Compass,
  camping: Tent,
  mountaineering: Mountain,
  climbing: MountainSnow,
  diving: Waves,
  swimming: Waves,
  sailing: Sailboat,
  kayaking: Ship,
  fishing: Fish,
  foraging: Leaf,
  cooking: CookingPot,
  photography: Camera,
  carpentry: Hammer,
  electrical: Zap,
  sewing: Scissors,
  tour_guiding: Flag,
};
const isSkill = (s: string): s is Skill => s in ICONS;

/** Self-declared skills as small cards (list skills with their icon, free-text ones with a sparkle). */
export function SkillCards({ skills }: { skills: ProfileSkills }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const cards = [
    ...skills.skills.filter(isSkill).map((s) => ({ key: s, label: tr(`skills.${s}`), Icon: ICONS[s] })),
    ...skills.custom_skills.map((s) => ({ key: `c:${s}`, label: s, Icon: Sparkles })),
  ];
  if (cards.length === 0) return null;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {tr('profile.skillsTitle')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {cards.map(({ key, label, Icon }) => (
          <View
            key={key}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.spacing.xs,
              paddingHorizontal: t.spacing.sm,
              paddingVertical: t.spacing.xs,
              borderRadius: t.radius.card,
              borderWidth: 1,
              borderColor: t.colors.border,
              backgroundColor: t.colors.surface,
            }}
          >
            <Icon size={18} color={t.colors.primary} />
            <Text variant="label">{label}</Text>
          </View>
        ))}
      </View>
      <Text variant="caption" tone="secondary">
        {tr('profile.skillsNote')}
      </Text>
    </View>
  );
}
