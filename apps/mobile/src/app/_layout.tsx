import '../lib/i18n';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorState, LoadingState } from '../components/ui';
import { ConfigMissing } from '../features/app/ConfigMissing';
import { useAuthStore } from '../features/auth/authStore';
import { useAuthBootstrap } from '../features/auth/useAuthBootstrap';
import { useMyProfile } from '../features/profile/api';
import { env } from '../lib/env';
import { errorKey } from '../lib/errors';
import { queryClient } from '../lib/queryClient';
import { ThemeProvider, useTheme } from '../theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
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
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  );
}

function RootNavigator() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const initialized = useAuthStore((s) => s.initialized);
  const session = useAuthStore((s) => s.session);
  const recovery = useAuthStore((s) => s.recovery);
  const profile = useMyProfile();

  if (!env) return <ConfigMissing />;
  if (!initialized || (session && profile.isPending)) return <LoadingState />;
  if (session && profile.isError) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;

  const signedOut = !session;
  const inRecovery = !!session && recovery;
  const needsProfile = !!session && !recovery && profile.data === null;
  const ready = !!session && !recovery && !!profile.data;

  return (
    <Stack
      screenOptions={{
        headerTitleStyle: { fontFamily: t.fontFamily.semibold },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Protected guard={signedOut}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={inRecovery}>
        <Stack.Screen name="reset-password" options={{ title: tr('auth.reset.title'), headerBackVisible: false }} />
      </Stack.Protected>
      <Stack.Protected guard={needsProfile}>
        <Stack.Screen name="profile-setup" options={{ title: tr('profile.setup.title'), headerBackVisible: false }} />
      </Stack.Protected>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ title: tr('notifications.title') }} />
        <Stack.Screen name="settings" options={{ title: tr('settings.title') }} />
        <Stack.Screen name="profile-edit" options={{ title: tr('profile.edit.title') }} />
      </Stack.Protected>
      <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
      <Stack.Screen name="legal/[doc]" options={{ presentation: 'modal', title: '' }} />
    </Stack>
  );
}
