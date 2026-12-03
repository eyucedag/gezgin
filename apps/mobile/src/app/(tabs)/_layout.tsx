import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Bell, Compass, Map, MessageCircle, Route, Settings, UserRound, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View, type ColorValue } from 'react-native';
import { Text } from '../../components/ui';
import { useUnreadMessages } from '../../features/messages/api';
import { useUnreadCount } from '../../features/notifications/api';
import { useTheme } from '../../theme';

function HeaderButtons() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const unread = useUnreadCount();
  const box = { width: t.minTouchTarget, height: t.minTouchTarget, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', marginRight: t.spacing.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread > 0 ? tr('notifications.openWithCount', { count: unread }) : tr('notifications.open')}
        onPress={() => router.push('/notifications')}
        hitSlop={4}
        style={box}
      >
        <Bell size={22} color={t.colors.onHeader} />
        {unread > 0 ? (
          <View
            style={{
              position: 'absolute',
              top: 6,
              right: 4,
              minWidth: 18,
              height: 18,
              borderRadius: 9,
              paddingHorizontal: 4,
              backgroundColor: t.colors.danger,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text variant="caption" style={{ color: '#FFFFFF', fontSize: 11, lineHeight: 14 }}>
              {unread > 9 ? '9+' : String(unread)}
            </Text>
          </View>
        ) : null}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('settings.open')} onPress={() => router.push('/settings')} hitSlop={4} style={box}>
        <Settings size={22} color={t.colors.onHeader} />
      </Pressable>
    </View>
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
  const unreadMessages = useUnreadMessages();
  return (
    <Tabs
      screenOptions={{
        headerRight: () => <HeaderButtons />,
        headerTitleStyle: { fontFamily: t.fontFamily.semibold },
        tabBarActiveTintColor: t.colors.onHeader,
        tabBarInactiveTintColor: t.colors.onHeaderMuted,
        tabBarLabelStyle: { fontFamily: t.fontFamily.medium },
        tabBarStyle: { backgroundColor: t.colors.header, borderTopColor: t.colors.header },
        headerStyle: { backgroundColor: t.colors.header },
        headerTintColor: t.colors.onHeader,
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr('tabs.map'), tabBarIcon: icon(Map) }} />
      <Tabs.Screen name="routes" options={{ title: tr('tabs.routes'), tabBarIcon: icon(Route) }} />
      <Tabs.Screen name="explore" options={{ title: tr('tabs.explore'), tabBarIcon: icon(Compass) }} />
      <Tabs.Screen
        name="messages"
        options={{ title: tr('tabs.messages'), tabBarIcon: icon(MessageCircle), tabBarBadge: unreadMessages > 0 ? (unreadMessages > 99 ? '99+' : unreadMessages) : undefined }}
      />
      <Tabs.Screen name="profile" options={{ title: tr('tabs.profile'), tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
