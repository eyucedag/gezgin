import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';
import { useTheme } from '../../theme';

/** Back button for headers that have none of their own (iOS modal sheets, the first admin screen). */
export function HeaderBack() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('common.back')}
      hitSlop={10}
      onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
      style={({ pressed }) => ({ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <ChevronLeft size={28} color={t.colors.textPrimary} />
    </Pressable>
  );
}

export const headerBack = { headerLeft: () => <HeaderBack /> };
