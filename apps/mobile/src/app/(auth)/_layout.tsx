import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme';

export default function AuthLayout() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerTitleStyle: { fontFamily: t.fontFamily.semibold },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in" options={{ title: tr('auth.signIn.title') }} />
      <Stack.Screen name="sign-up" options={{ title: tr('auth.signUp.title') }} />
      <Stack.Screen name="verify-email" options={{ title: tr('auth.verify.title'), headerBackVisible: false }} />
      <Stack.Screen name="forgot-password" options={{ title: tr('auth.forgot.title') }} />
    </Stack>
  );
}
