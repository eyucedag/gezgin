import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme';
import { SectionTitle } from './SectionTitle';
import { Text } from './Text';

/** A section whose heading opens and closes it (route stops, budget). `summary` stays visible when closed. */
export function CollapsibleSection({
  icon,
  title,
  tint = 0,
  summary,
  defaultOpen = true,
  children,
}: {
  icon: LucideIcon;
  title: string;
  tint?: number;
  summary?: string | null | undefined;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={summary ? `${title}, ${summary}` : title}
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs, minHeight: 44, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ flex: 1 }}>
          <SectionTitle icon={icon} title={title} tint={tint} />
        </View>
        {summary ? (
          <Text variant="caption" tone="secondary">
            {summary}
          </Text>
        ) : null}
        <Chevron size={20} color={t.colors.textSecondary} />
      </Pressable>
      {open ? children : null}
    </View>
  );
}
