import '../lib/i18n';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider, usePathname, type ErrorBoundaryProps, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { AppTabBar, useTabBarVisible } from '../features/app/AppTabBar';
import { ActionMenuHost, Button, KeyboardDismissButton, ErrorState, LoadingState, Text } from '../components/ui';
import { ConfigMissing } from '../features/app/ConfigMissing';
import { useAuthStore } from '../features/auth/authStore';
import { useIntroStore } from '../features/intro/introStore';
import { useLanguageStore } from '../features/app/languageStore';
import { useAuthBootstrap } from '../features/auth/useAuthBootstrap';
import { flushErrorQueue, installErrorReporting, reportError, setCurrentScreen } from '../features/errors/reporter';
import { useMyName, useMyProfile } from '../features/profile/api';
import { hasLegalUpdates } from '../features/kvkk/legalUpdate';
import { useLegalUpdates } from '../features/kvkk/useLegalUpdates';
import { usePresenceHeartbeat } from '../features/social/api';
import { JourneyTracker } from '../features/journeys/JourneyTracker';
import { useLocationSharer } from '../features/sharing/api';
import { useMessagesRealtime } from '../features/messages/api';
import { usePushBootstrap } from '../features/push/usePush';
import { env } from '../lib/env';
import { errorKey } from '../lib/errors';
import { queryClient } from '../lib/queryClient';
import { ThemeProvider, useTheme } from '../theme';
import { headerBack } from '../features/app/HeaderBack';
import { useStackScreenOptions } from '../features/app/stackOptions';

// Crash / error reports (own database; see features/errors/reporter.ts).
installErrorReporting(queryClient);

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  useAuthBootstrap();
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <NavigationTheme>{fontsLoaded ? <RootNavigator /> : <LoadingState />}</NavigationTheme>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function NavigationTheme({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const navTheme = useMemo(() => {
    const base = t.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: t.colors.primary,
        background: t.colors.background,
        card: t.colors.surface,
        text: t.colors.textPrimary,
        border: t.colors.border,
        notification: t.colors.accent,
      },
    };
  }, [t]);
  return (
    <NavigationThemeProvider value={navTheme}>
      {/* Light status bar text: the header band is dark green in both themes. */}
      <StatusBar style="light" />
      {children}
    </NavigationThemeProvider>
  );
}

function RootNavigator() {
  const screenOptions = useStackScreenOptions();
  const { t: tr } = useTranslation();
  const initialized = useAuthStore((s) => s.initialized);
  const session = useAuthStore((s) => s.session);
  const recovery = useAuthStore((s) => s.recovery);
  const guestFlag = useAuthStore((s) => s.guest);
  const introHydrated = useIntroStore((s) => s.hydrated);
  const introSeen = useIntroStore((s) => s.seen);
  // The saved language is applied before the first screen, so it does not flash in the phone's language.
  const languageHydrated = useLanguageStore((s) => s.hydrated);
  const profile = useMyProfile();
  const name = useMyName();
  const legalUpdates = useLegalUpdates();
  usePresenceHeartbeat(!!session && !!profile.data);
  useLocationSharer(!!session && !!profile.data);
  useMessagesRealtime(!!session && !!profile.data);
  usePushBootstrap(!!session && !!profile.data);
  const pathname = usePathname();
  useEffect(() => setCurrentScreen(pathname), [pathname]);
  // Reports saved while offline or signed out are sent once signed in.
  const userId = session?.user.id;
  useEffect(() => {
    if (userId) void flushErrorQueue();
  }, [userId]);
  const insets = useSafeAreaInsets();
  // Same condition as `ready || guest` below (hooks must run before the early returns).
  const legalPending = legalUpdates !== null && hasLegalUpdates(legalUpdates);
  const tabBarShown = useTabBarVisible(session ? !recovery && !!profile.data && !!name.data && !legalPending : guestFlag);

  if (!env) return <ConfigMissing />;
  if (!initialized || !introHydrated || !languageHydrated || (session && (profile.isPending || (profile.data && name.isPending)))) return <LoadingState />;
  // With a saved copy (offline start) a failed refresh keeps the app usable; only block when there is no data at all.
  if (session && profile.isError && profile.data === undefined) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;
  if (session && profile.data && name.isError && name.data === undefined) return <ErrorState messageKey={errorKey(name.error)} onRetry={() => void name.refetch()} />;

  const signedOut = !session;
  const inRecovery = !!session && recovery;
  const needsProfile = !!session && !recovery && profile.data === null;
  // Accounts created before first/last name became mandatory complete it once.
  const needsName = !!session && !recovery && !!profile.data && name.data === null;
  const signedIn = !!session && !recovery && !!profile.data && !needsName;
  // A legal text changed since it was accepted: accept (or acknowledge) it first. Emergency stays open.
  const needsLegal = signedIn && legalPending;
  const ready = signedIn && !needsLegal;
  // Guest: no session, chose "browse without an account" on the welcome screen.
  const guest = signedOut && guestFlag;
  // First launch on this device: a short intro before the welcome screen.
  const needsIntro = signedOut && !guest && !introSeen;
  // Where a blocked route sends the user. Explicit, so it never depends on route ordering.
  const home: Href = signedOut
    ? guest
      ? '/'
      : needsIntro
        ? '/intro'
        : '/welcome'
    : inRecovery
      ? '/reset-password'
      : needsProfile
        ? '/profile-setup'
        : needsName
          ? '/name-setup'
          : needsLegal
            ? '/legal-update'
            : '/';

  return (
    <>
      {/* A running journey keeps recording while updated legal texts are shown. */}
      <JourneyTracker enabled={signedIn} />
      <View style={{ flex: 1 }}>
      {/* With the tab bar below, screens must not add their own bottom inset (it showed as an empty strip). */}
      <SafeAreaInsetsContext.Provider value={tabBarShown ? { ...insets, bottom: 0 } : insets}>
      <Stack screenOptions={screenOptions}>
        {/* Navigation is driven only by these guards (no Redirects / manual replaces on state change).
          When a guard flips, Expo Router sends the user to `home`. */}
        <Stack.Protected guard={ready || guest} redirectTo={home}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="altitude" options={{ title: tr('tools.altitudeTitle') }} />
          <Stack.Screen name="compass" options={{ title: tr('tools.compassTitle') }} />
        </Stack.Protected>
        {/* Emergency is never behind the legal update screen. */}
        <Stack.Protected guard={ready || guest || needsLegal} redirectTo={home}>
          <Stack.Screen name="emergency" options={{ title: tr('emergency.title'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="emergency-contacts" options={{ title: tr('emergencyContacts.title'), ...headerBack }} />
          <Stack.Screen name="sos-light" options={{ title: tr('tools.sosTitle') }} />
        </Stack.Protected>
        <Stack.Protected guard={needsLegal} redirectTo={home}>
          <Stack.Screen name="legal-update" options={{ title: tr('legalUpdate.screenTitle'), headerBackVisible: false }} />
        </Stack.Protected>
        <Stack.Protected guard={ready} redirectTo={home}>
          <Stack.Screen name="search" options={{ title: tr('search.title'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="notifications" options={{ title: tr('notifications.title') }} />
          <Stack.Screen name="settings" options={{ title: tr('settings.title') }} />
          <Stack.Screen name="profile-edit" options={{ title: tr('profile.edit.title') }} />
          <Stack.Screen name="place-new" options={{ title: tr('place.new.title'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="submissions" options={{ title: tr('submissions.title') }} />
          <Stack.Screen name="feedback" options={{ title: tr('feedback.title') }} />
          <Stack.Screen name="consents" options={{ title: tr('kvkk.consents.title') }} />
          <Stack.Screen name="data-requests" options={{ title: tr('kvkk.requests.title') }} />
          <Stack.Screen name="place-review" options={{ title: tr('reviews.formTitle'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="place-report" options={{ title: tr('placeReport.title'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="my-places" options={{ title: '' }} />
          <Stack.Screen name="username-change" options={{ title: tr('usernameChange.title') }} />
          <Stack.Screen name="profile-links" options={{ title: tr('profileLinks.title') }} />
          <Stack.Screen name="verification" options={{ title: tr('profileVerify.title') }} />
          <Stack.Screen name="location-sharing" options={{ title: tr('sharing.title') }} />
          <Stack.Screen
            name="journey-start"
            options={{
              title: tr('journeys.startTitle'),
              presentation: 'modal',
              ...headerBack,
            }}
          />
          <Stack.Screen name="journey/index" options={{ title: tr('journeys.activeTitle') }} />
          <Stack.Screen name="journey/[id]" options={{ title: '' }} />
          <Stack.Screen name="journeys" options={{ title: tr('journeys.historyTitle') }} />
          <Stack.Screen name="route-edit" options={{ title: tr('routes.editTitle') }} />
          <Stack.Screen name="route/[id]" options={{ title: '' }} />
          <Stack.Screen name="goals" options={{ title: tr('goals.title') }} />
          <Stack.Screen name="guides/index" options={{ title: tr('guides.title') }} />
          <Stack.Screen name="guides/[id]" options={{ title: '' }} />
          <Stack.Screen name="equipment/index" options={{ title: tr('equipment.title') }} />
          <Stack.Screen name="equipment/[id]" options={{ title: '' }} />
          <Stack.Screen name="chat-people" options={{ title: tr('chat.people') }} />
          <Stack.Screen name="route-memory" options={{ title: tr('memory.title') }} />
          <Stack.Screen name="route-invite" options={{ title: tr('routes.people.invite') }} />
          <Stack.Screen name="route-pick" options={{ title: tr('routes.addToRoute'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="u/[username]" options={{ title: '' }} />
          <Stack.Screen name="people" options={{ title: '' }} />
          <Stack.Screen name="post/[id]" options={{ title: '' }} />
          <Stack.Screen name="tag/[tag]" options={{ title: '' }} />
          <Stack.Screen name="shared-route/[id]" options={{ title: tr('sharedRoute.title') }} />
          <Stack.Screen name="chats-archived" options={{ title: tr('chat.archivedTitle') }} />
          <Stack.Screen name="post-edit" options={{ title: tr('posts.editTitle'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="follow-requests" options={{ title: tr('profile.requests.title') }} />
          <Stack.Screen name="blocked" options={{ title: tr('profile.blockedTitle') }} />
          <Stack.Screen name="weather" options={{ title: tr('weather.title') }} />
          <Stack.Screen name="sun-moon" options={{ title: tr('sunMoon.title') }} />
          <Stack.Screen name="chat/[id]" options={{ title: '' }} />
          <Stack.Screen name="message-requests" options={{ title: tr('chat.requestsTitle') }} />
          <Stack.Screen name="report" options={{ title: tr('report.title'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="alerts" options={{ title: tr('alerts.title'), ...headerBack }} />
          <Stack.Screen name="alert-edit" options={{ title: tr('alerts.editTitle'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="send-place" options={{ title: tr('chat.sendPlaceTitle'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="send-route" options={{ title: tr('chat.sendRouteTitle'), presentation: 'modal', ...headerBack }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
          <Stack.Screen name="tour" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        </Stack.Protected>
        <Stack.Protected guard={needsProfile} redirectTo={home}>
          <Stack.Screen
            name="profile-setup"
            options={{
              title: tr('profile.setup.title'),
              headerBackVisible: false,
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={needsName} redirectTo={home}>
          <Stack.Screen
            name="name-setup"
            options={{
              title: tr('profile.nameSetup.title'),
              headerBackVisible: false,
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={inRecovery} redirectTo={home}>
          <Stack.Screen
            name="reset-password"
            options={{
              title: tr('auth.reset.title'),
              headerBackVisible: false,
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={needsIntro} redirectTo={home}>
          <Stack.Screen name="intro" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedOut && !guest && !needsIntro} redirectTo={home}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        <Stack.Screen name="legal/[doc]" options={{ presentation: 'modal', ...headerBack, title: '' }} />
      </Stack>
      </SafeAreaInsetsContext.Provider>
      </View>
      <AppTabBar enabled={ready || guest} />
      <KeyboardDismissButton />
      <ActionMenuHost />
    </>
  );
}

/**
 * Last resort for a screen that fails while rendering: without it the release app shows a blank, frozen screen.
 * Shows the error text so it can be reported, and lets the user try again.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    void reportError(error, 'render', true);
  }, [error]);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppError message={error.message} onRetry={() => void retry()} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.md, backgroundColor: t.colors.background }}>
      <Text variant="heading" accessibilityRole="alert">
        {tr('appError.title')}
      </Text>
      <Text tone="secondary">{tr('appError.body')}</Text>
      <Text variant="caption" tone="secondary" selectable>
        {message.slice(0, 500)}
      </Text>
      <Button label={tr('appError.retry')} onPress={onRetry} />
    </View>
  );
}
