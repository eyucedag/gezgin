import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

/** Section heading with a coloured icon circle (Settings and similar pages). */
export function SectionTitle({ icon: Icon, title, tint = 0 }: { icon: LucideIcon; title: string; tint?: number }) {
  const t = useTheme();
  const c = t.colors.tints[tint % t.colors.tints.length];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, marginTop: t.spacing.xs }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c?.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={c?.fg} />
      </View>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}
