import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { cardShadow } from './cardShadow';
import { GradientFill } from './GradientFill';
import { SectionTitle } from './SectionTitle';

/** A titled card (`dense`: tighter rows) that groups one section of a page (Settings-style), with a thin theme-coloured strip on top. */
export function SectionCard({ icon, title, tint = 0, dense = false, children }: { icon: LucideIcon; title: string; tint?: number; dense?: boolean; children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={[
        { gap: dense ? t.spacing.xxs : t.spacing.xs + 2, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface },
        cardShadow(t.scheme),
        { borderColor: t.colors.cardBorder },
      ]}
    >
      {/* Clipped layer for the strip; the shadow stays on the card itself so it is not cut off on iOS. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: t.radius.card - 1, overflow: 'hidden' }}>
        <View style={{ height: 4 }}>
          <GradientFill from={t.colors.primary} to={t.colors.accent} direction="horizontal" />
        </View>
      </View>
      <SectionTitle icon={icon} title={title} tint={tint} />
      {children}
    </View>
  );
}
