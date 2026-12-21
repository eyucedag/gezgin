import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
  /** Leading icon; replaces the check mark (selection still shows in the colours). */
  icon?: ReactNode;
}

export function Chip({ label, selected, onToggle, disabled = false, icon }: ChipProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      onPress={onToggle}
      disabled={disabled}
      style={({ pressed }) => [
        styles.chip,
        {
          minHeight: t.minTouchTarget - 4,
          borderRadius: t.radius.chip,
          paddingHorizontal: t.spacing.md,
          gap: t.spacing.xxs,
          backgroundColor: selected ? t.colors.primarySoft : t.colors.surface,
          borderColor: selected ? t.colors.primary : t.colors.border,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ?? (selected ? <Check size={16} color={t.colors.primary} /> : null)}
      <Text variant="label" style={selected ? { color: t.colors.primary, fontFamily: t.fontFamily.semibold } : undefined}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
});
