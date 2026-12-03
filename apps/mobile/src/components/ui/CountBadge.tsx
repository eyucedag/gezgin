import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

/** Small unread counter (tab bar, notification bell). Nothing is drawn for 0. */
export function CountBadge({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  if (count <= 0) return null;
  return (
    <View
      style={[
        { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: t.colors.danger, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}
    >
      <Text variant="caption" style={{ color: t.colors.onDanger, fontSize: 11, lineHeight: 14 }}>
        {count > 99 ? '99+' : String(count)}
      </Text>
    </View>
  );
}
