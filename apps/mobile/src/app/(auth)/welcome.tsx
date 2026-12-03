import { useAuthStore } from '../../features/auth/authStore';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Compass } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Screen, Text } from '../../components/ui';
import { useTheme } from '../../theme';

export default function Welcome() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  // The root guard opens the map once guest mode is on.
  const setGuest = useAuthStore((s) => s.setGuest);
  return (
    <Screen edges={['top', 'bottom']} center>
      {/* No header band here, so the status bar follows the light / dark background. */}
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1, justifyContent: 'center', gap: t.spacing.md }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: t.radius.card,
            backgroundColor: t.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Compass size={40} color={t.colors.textOnPrimary} />
        </View>
        <Text variant="display" accessibilityRole="header">
          {tr('auth.welcome.title')}
        </Text>
        <Text tone="secondary">{tr('auth.welcome.body')}</Text>
      </View>
      <View style={{ gap: t.spacing.sm }}>
        <Button label={tr('auth.welcome.signUp')} onPress={() => router.push('/sign-up')} />
        <Button label={tr('auth.welcome.signIn')} variant="secondary" onPress={() => router.push('/sign-in')} />
        <Button label={tr('guest.browse')} variant="ghost" onPress={() => setGuest(true)} />
      </View>
    </Screen>
  );
}
