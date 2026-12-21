import { router, useNavigationContainerRef, useSegments } from 'expo-router';
import { Compass, Map, MessageCircle, Route, UserRound, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { CountBadge, GradientFill, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { useUnreadMessages } from '../messages/api';

export const TAB_NAMES = ['index', 'routes', 'explore', 'messages', 'profile'] as const;
export type TabName = (typeof TAB_NAMES)[number];
const HREF = { index: '/', routes: '/routes', explore: '/explore', messages: '/messages', profile: '/profile' } as const;
const ICON: Record<TabName, LucideIcon> = { index: Map, routes: Route, explore: Compass, messages: MessageCircle, profile: UserRound };
const LABEL: Record<TabName, string> = { index: 'tabs.map', routes: 'tabs.routes', explore: 'tabs.explore', messages: 'tabs.messages', profile: 'tabs.profile' };

/**
 * Screens shown without the bar: sign-in / set-up flows, full-screen tools, modal sheets and chats (their
 * input sits right above the keyboard). Everything else keeps the tab bar (owner decision 2026-12-03).
 */
const HIDDEN = new Set([
  '(auth)', 'auth', 'legal', 'profile-setup', 'name-setup', 'reset-password', 'chat', 'sos-light',
  'emergency', 'search', 'place-new', 'place-review', 'place-report', 'journey-start', 'route-pick', 'post-edit',
  'report', 'alert-edit', 'send-place',
]);

/** Pure: which tab is active and whether the bar shows, from the current route segments. */
export function tabBarState(segments: readonly string[], lastTab: TabName): { visible: boolean; active: TabName } {
  const first = segments[0] ?? '(tabs)';
  if (first === '(tabs)') {
    const name = segments[1] ?? 'index';
    return { visible: true, active: (TAB_NAMES as readonly string[]).includes(name) ? (name as TabName) : 'index' };
  }
  return { visible: !HIDDEN.has(first), active: lastTab };
}

/** Whether the bar is on screen for these segments (the screens above it then need no bottom safe-area inset). */
export function useTabBarVisible(enabled: boolean): boolean {
  const segments = useSegments();
  const lastTab = useLastTab((s) => s.tab);
  return enabled && tabBarState(segments, lastTab).visible;
}

/** The bar sits lower into the home-indicator area (owner request 2026-12-07); labels stay clear of it. */
const TAB_BAR_INSET_TRIM = 14;

const useLastTab = create<{ tab: TabName; set: (t: TabName) => void }>((set) => ({ tab: 'index', set: (tab) => set({ tab }) }));

/** The bottom tab bar, drawn once under the root stack so it stays on screen on pushed pages too. */
export function AppTabBar({ enabled }: { enabled: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const nav = useNavigationContainerRef();
  const unread = useUnreadMessages();
  const { tab: lastTab, set: setLastTab } = useLastTab();
  const { visible, active } = tabBarState(segments, lastTab);
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    if (segments[0] === '(tabs)') setLastTab(active);
  }, [segments, active, setLastTab]);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (!enabled || !visible || keyboard) return null;

  const open = (name: TabName) => {
    if (segments[0] !== '(tabs)') {
      // Back to the tabs screen at the bottom of the root stack, then switch tab.
      const root = nav.getRootState();
      if (root?.key) nav.dispatch({ type: 'POP_TO_TOP', target: root.key });
    }
    router.navigate(HREF[name]);
  };

  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', backgroundColor: t.colors.header, overflow: 'hidden', paddingBottom: Math.max(insets.bottom - TAB_BAR_INSET_TRIM, 0), paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <GradientFill from={t.colors.header} to={t.colors.headerTo} direction="vertical" />
      {TAB_NAMES.map((name) => {
        const Icon = ICON[name];
        const on = name === active;
        const color = on ? t.colors.onHeader : t.colors.onHeaderMuted;
        const badge = name === 'messages' && unread > 0 ? (unread > 99 ? '99+' : String(unread)) : null;
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={badge ? `${tr(LABEL[name])}, ${badge}` : tr(LABEL[name])}
            onPress={() => open(name)}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 6,
              minHeight: 52,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            {/* The selected tab is a rounded pill with a soft glow (rich look, 2026-12-21). */}
            <View
              style={[
                { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: t.radius.button + 2, backgroundColor: on ? t.colors.tabActive : 'transparent' },
                on ? { shadowColor: t.colors.primary, shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 } : null,
              ]}
            >
              <View>
                <Icon size={24} color={color} />
                {name === 'messages' ? <CountBadge count={unread} style={{ position: 'absolute', top: -4, right: -12 }} /> : null}
              </View>
              <Text variant="caption" numberOfLines={1} style={{ color, fontFamily: t.fontFamily.medium, marginTop: 2 }}>
                {tr(LABEL[name])}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
