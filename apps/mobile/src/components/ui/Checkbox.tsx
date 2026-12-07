import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Shorter row for dense lists (settings); the tap area keeps its size via hitSlop. */
  compact?: boolean;
}

export function Checkbox({ label, checked, onChange, compact = false }: CheckboxProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      hitSlop={compact ? 6 : undefined}
      style={[styles.row, { gap: t.spacing.sm, minHeight: compact ? 32 : t.minTouchTarget }]}
    >
      <View
        style={[
          styles.box,
          {
            borderRadius: 6,
            borderColor: checked ? t.colors.primary : t.colors.textSecondary,
            backgroundColor: checked ? t.colors.primary : 'transparent',
          },
        ]}
      >
        {checked ? <Check size={16} color={t.colors.textOnPrimary} /> : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  box: { width: 24, height: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
});
