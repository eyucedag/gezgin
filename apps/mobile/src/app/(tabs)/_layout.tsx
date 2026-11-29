import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Bell, Compass, Map, MessageCircle, Route, UserRound, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, type ColorValue } from 'react-native';
import { useTheme } from '../../theme';

function NotificationsButton() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('notifications.open')}
      onPress={() => router.push('/notifications')}
      hitSlop={8}
      style={{ width: t.minTouchTarget, height: t.minTouchTarget, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.xs }}
    >
      <Bell size={22} color={t.colors.textPrimary} />
    </Pressable>
  );
}

function icon(Icon: LucideIcon) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon color={typeof color === 'string' ? color : undefined} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerRight: () => <NotificationsButton />,
        headerTitleStyle: { fontFamily: t.fontFamily.semibold },
        tabBarActiveTintColor: t.colors.primary,
        tabBarInactiveTintColor: t.colors.textSecondary,
        tabBarLabelStyle: { fontFamily: t.fontFamily.medium },
        tabBarStyle: { backgroundColor: t.colors.surface, borderTopColor: t.colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr('tabs.map'), tabBarIcon: icon(Map) }} />
      <Tabs.Screen name="routes" options={{ title: tr('tabs.routes'), tabBarIcon: icon(Route) }} />
      <Tabs.Screen name="explore" options={{ title: tr('tabs.explore'), tabBarIcon: icon(Compass) }} />
      <Tabs.Screen name="messages" options={{ title: tr('tabs.messages'), tabBarIcon: icon(MessageCircle) }} />
      <Tabs.Screen name="profile" options={{ title: tr('tabs.profile'), tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
