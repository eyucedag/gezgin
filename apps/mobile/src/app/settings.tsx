import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text } from '../components/ui';
import { signOut } from '../features/auth/api';
import { useAuthStore } from '../features/auth/authStore';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';
import { useThemeStore, type ThemePreference } from '../theme/themeStore';

const THEMES: { value: ThemePreference; key: string }[] = [
  { value: 'system', key: 'settings.themeSystem' },
  { value: 'light', key: 'settings.themeLight' },
  { value: 'dark', key: 'settings.themeDark' },
];

export default function Settings() {
  const th = useTheme();
  const { t } = useTranslation();
  const email = useAuthStore((s) => s.session?.user.email ?? '');
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const doSignOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await signOut();
    } catch (e) {
      setError(errorKey(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Text variant="heading" accessibilityRole="header">
        {t('settings.appearance')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: th.spacing.xs }} accessibilityRole="radiogroup">
        {THEMES.map((o) => (
          <Chip key={o.value} label={t(o.key)} selected={preference === o.value} onToggle={() => setPreference(o.value)} />
        ))}
      </View>

      <Text variant="heading" accessibilityRole="header">
        {t('settings.language')}
      </Text>
      <Text tone="secondary">{t('settings.languageOnlyTurkish')}</Text>

      <Text variant="heading" accessibilityRole="header">
        {t('settings.help')}
      </Text>
      <Button label={t('settings.feedback')} variant="secondary" onPress={() => router.push('/feedback')} />

      <Text variant="heading" accessibilityRole="header">
        {t('settings.legal')}
      </Text>
      {(['terms', 'privacy_notice', 'cross_border_transfer'] as const).map((doc) => (
        <Button
          key={doc}
          variant="ghost"
          fullWidth={false}
          label={t(`legal.${doc}.title`)}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc } })}
        />
      ))}

      <Text variant="heading" accessibilityRole="header">
        {t('settings.account')}
      </Text>
      <Text tone="secondary">{t('settings.signedInAs', { email })}</Text>
      {error ? <InlineMessage tone="danger" text={t(error)} /> : null}
      <Button label={t('auth.signOut')} variant="danger" loading={busy} onPress={doSignOut} />
      <Text variant="caption" tone="secondary" align="center">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '-' })}
      </Text>
    </Screen>
  );
}
