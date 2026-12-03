import { tintIndex } from './cardShadow';
import { Image } from 'expo-image';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { toUpperLocale } from '../../lib/i18n';
import { Text } from './Text';

export function Avatar({ uri, name, size = 72 }: { uri?: string | null | undefined; name: string; size?: number }) {
  const t = useTheme();
  const initial = toUpperLocale(name.trim().charAt(0) || '?');
  // Each person gets their own soft colour (stable by name).
  const tint = t.colors.tints[tintIndex(name, t.colors.tints.length)];
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: uri ? t.colors.surfaceMuted : tint?.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={150} />
      ) : (
        <Text variant="title" style={{ color: tint?.fg, fontSize: Math.max(12, size * 0.4), lineHeight: Math.max(16, size * 0.5) }}>
          {initial}
        </Text>
      )}
    </View>
  );
}
