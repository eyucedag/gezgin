import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable } from 'react-native';
import { useTheme } from '../../theme';

export interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  size?: number;
  /** `danger`: filled red (emergency shortcut) */
  tone?: 'default' | 'danger';
}

/** Round floating button for map controls. Always has an accessible label. */
export function IconButton({ icon: Icon, label, onPress, busy = false, disabled = false, size = 48, tone = 'default' }: IconButtonProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tone === 'danger' ? t.colors.danger : t.colors.surfaceRaised,
        borderWidth: 1,
        borderColor: tone === 'danger' ? t.colors.danger : t.colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      })}
    >
      {busy ? <ActivityIndicator color={t.colors.primary} /> : <Icon size={22} color={tone === 'danger' ? '#FFFFFF' : t.colors.textPrimary} />}
    </Pressable>
  );
}
