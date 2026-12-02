import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Alert } from 'react-native';
import { Button, Checkbox, Chip, InlineMessage, Screen, Text } from '../components/ui';
import { useMyProfile, useUpdatePrivacy } from '../features/profile/api';
import { signOut } from '../features/auth/api';
import { useAuthStore } from '../features/auth/authStore';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';
import { useThemeStore, type ThemePreference } from '../theme/themeStore';
import { PushSettings } from '../features/push/PushSettings';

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
  const profile = useMyProfile();
  const privacy = useUpdatePrivacy();
  const p = profile.data;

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
        {t('settings.privacy')}
      </Text>
      {p ? (
        <View style={{ gap: th.spacing.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: th.spacing.xs }} accessibilityRole="radiogroup">
            <Chip label={t('settings.profilePublic')} selected={p.visibility !== 'private'} onToggle={() => privacy.mutate({ visibility: 'public' })} />
            <Chip label={t('settings.profilePrivate')} selected={p.visibility === 'private'} onToggle={() => privacy.mutate({ visibility: 'private' })} />
          </View>
          <Text variant="caption" tone="secondary">
            {t(p.visibility === 'private' ? 'settings.profilePrivateHint' : 'settings.profilePublicHint')}
          </Text>
          <Checkbox label={t('settings.showOnline')} checked={p.show_online} onChange={(v) => privacy.mutate({ show_online: v })} />
          <Checkbox label={t('settings.showAge')} checked={p.show_age} onChange={(v) => privacy.mutate({ show_age: v })} />
          <Checkbox label={t('settings.showTravelStats')} checked={p.show_travel_stats} onChange={(v) => privacy.mutate({ show_travel_stats: v })} />
          <Text variant="label" tone="secondary">
            {t('settings.messages')}
          </Text>
          <Checkbox
            label={t('settings.messageRequestsAllowed')}
            checked={p.messaging_policy === 'everyone'}
            onChange={(v) => privacy.mutate({ messaging_policy: v ? 'everyone' : 'nobody' })}
          />
          <Text variant="caption" tone="secondary">
            {t(p.messaging_policy === 'everyone' ? 'settings.messageRequestsOn' : 'settings.messageRequestsOff')}
          </Text>
          <Checkbox label={t('settings.readReceipts')} checked={p.show_read_receipts} onChange={(v) => privacy.mutate({ show_read_receipts: v })} />
          <Text variant="caption" tone="secondary">
            {t('settings.readReceiptsHint')}
          </Text>
          {privacy.error ? <InlineMessage tone="danger" text={t(errorKey(privacy.error))} /> : null}
          <Button label={t('settings.blocked')} variant="secondary" fullWidth={false} onPress={() => router.push('/blocked')} />
        </View>
      ) : null}

      {p ? <PushSettings profile={p} /> : null}

      <Text variant="heading" accessibilityRole="header">
        {t('settings.language')}
      </Text>
      <Text tone="secondary">{t('settings.languageOnlyTurkish')}</Text>

      <Text variant="heading" accessibilityRole="header">
        {t('settings.help')}
      </Text>
      <Button label={t('settings.feedback')} variant="secondary" fullWidth={false} onPress={() => router.push('/feedback')} />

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
      <Button
        label={t('auth.signOut')}
        variant="danger"
        loading={busy}
        onPress={() =>
          Alert.alert(t('auth.signOutConfirm'), undefined, [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('auth.signOut'), style: 'destructive', onPress: () => void doSignOut() },
          ])
        }
      />
      <Text variant="caption" tone="secondary" align="center">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '-' })}
      </Text>
    </Screen>
  );
}
