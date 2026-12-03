import { useAuthStore, useIsGuest } from '../../features/auth/authStore';
import Svg, { Path } from 'react-native-svg';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Bell, Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { CountBadge, Text } from '../../components/ui';
import { useUnreadCount } from '../../features/notifications/api';
import { useTheme } from '../../theme';

function HeaderButtons() {
  const guest = useIsGuest();
  if (guest) return <GuestSignInButton />;
  return <SignedHeaderButtons />;
}

/** Guests: one "Giriş yap" button instead of notifications / settings. */
function GuestSignInButton() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const setGuest = useAuthStore((s) => s.setGuest);
  return (
    <Pressable accessibilityRole="button" onPress={() => setGuest(false)} hitSlop={6} style={{ marginRight: t.spacing.md, minHeight: t.minTouchTarget, justifyContent: 'center' }}>
      <Text variant="label" style={{ color: t.colors.onHeader }}>
        {tr('guest.signIn')}
      </Text>
    </Pressable>
  );
}

function SignedHeaderButtons() {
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
        <CountBadge count={unread} style={{ position: 'absolute', top: 6, right: 4 }} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('settings.open')} onPress={() => router.push('/settings')} hitSlop={4} style={box}>
        <Settings size={22} color={t.colors.onHeader} />
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Tabs
      // The bar is drawn once in the root layout (AppTabBar) so it also stays on pushed screens.
      tabBar={() => null}
      screenOptions={{
        headerRight: () => <HeaderButtons />,
        headerTitleStyle: { fontFamily: t.fontFamily.semibold },
        headerStyle: { backgroundColor: t.colors.header },
        // Forest band with a faint mountain line along its lower edge.
        headerBackground: () => (
          <View style={{ flex: 1, backgroundColor: t.colors.header, overflow: 'hidden' }}>
            <Svg width="100%" height={18} viewBox="0 0 360 18" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0 }}>
              <Path d="M0 18 L40 8 L70 14 L120 2 L170 12 L210 6 L260 14 L310 4 L360 12 L360 18 Z" fill={t.colors.onHeader} opacity={0.08} />
            </Svg>
          </View>
        ),
        headerTintColor: t.colors.onHeader,
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr('tabs.map') }} />
      <Tabs.Screen name="routes" options={{ title: tr('tabs.routes') }} />
      <Tabs.Screen name="explore" options={{ title: tr('tabs.explore') }} />
      <Tabs.Screen
        name="messages"
        options={{ title: tr('tabs.messages') }}
      />
      <Tabs.Screen name="profile" options={{ title: tr('tabs.profile') }} />
    </Tabs>
  );
}
