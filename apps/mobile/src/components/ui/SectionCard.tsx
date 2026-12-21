import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { cardShadow } from './cardShadow';
import { SectionTitle } from './SectionTitle';

/** A titled card (`dense`: tighter rows) that groups one section of a page (Settings-style). */
export function SectionCard({ icon, title, tint = 0, dense = false, children }: { icon: LucideIcon; title: string; tint?: number; dense?: boolean; children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={[
        { gap: dense ? t.spacing.xxs : t.spacing.xs + 2, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface },
        cardShadow(t.scheme),
      ]}
    >
      <SectionTitle icon={icon} title={title} tint={tint} />
      {children}
    </View>
  );
}
