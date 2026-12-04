import { Download, Languages, LifeBuoy, Lock, Palette, Scale, UserRound } from 'lucide-react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Alert, Pressable } from 'react-native';
import { Button, Checkbox, Chip, InlineMessage, Screen, Text, SectionCard } from '../components/ui';
import { useMyProfile, useUpdatePrivacy } from '../features/profile/api';
import { signOut } from '../features/auth/api';
import { useAuthStore } from '../features/auth/authStore';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';
import { THEME_NAMES, themes } from '@gezgin/design-tokens';
import { useThemeStore, type ThemePreference } from '../theme/themeStore';
import { PushSettings } from '../features/push/PushSettings';
import { useDeleteAccount, useExportMyData } from '../features/account/api';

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
  const palette = useThemeStore((s) => s.palette);
  const setPalette = useThemeStore((s) => s.setPalette);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const profile = useMyProfile();
  const privacy = useUpdatePrivacy();
  const p = profile.data;
  const exportData = useExportMyData();
  const deleteAccount = useDeleteAccount();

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
      <SectionCard icon={Palette} tint={3} title={t('settings.appearance')}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: th.spacing.xs }} accessibilityRole="radiogroup">
        {THEMES.map((o) => (
          <Chip key={o.value} label={t(o.key)} selected={preference === o.value} onToggle={() => setPreference(o.value)} />
        ))}
      </View>
      <Text variant="label">{t('settings.colorTheme')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: th.spacing.xs }} accessibilityRole="radiogroup">
        {THEME_NAMES.map((n) => {
          const c = themes[n][th.scheme];
          const on = palette === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t(`settings.themes.${n}`)}
              onPress={() => setPalette(n)}
              style={{ width: '31%', flexGrow: 1, alignItems: 'center', gap: th.spacing.xxs, padding: th.spacing.xs, borderRadius: th.radius.button, borderWidth: 2, borderColor: on ? th.colors.primary : th.colors.border }}
            >
              {/* Swatch: header colour with the accent as a small dot. */}
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.header, alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c.accent, borderWidth: 2, borderColor: th.colors.surfaceRaised }} />
              </View>
              <Text variant="caption" style={{ fontFamily: on ? th.fontFamily.semibold : th.fontFamily.regular }}>
                {t(`settings.themes.${n}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      </SectionCard>

      <SectionCard icon={Lock} tint={1} title={t('settings.privacy')}>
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

      </SectionCard>

      {p ? <PushSettings profile={p} /> : null}


      <SectionCard icon={Languages} tint={0} title={t('settings.language')}>
      <Text tone="secondary">{t('settings.languageOnlyTurkish')}</Text>

      </SectionCard>

      <SectionCard icon={LifeBuoy} tint={2} title={t('settings.help')}>
      <Button label={t('settings.feedback')} variant="secondary" fullWidth={false} onPress={() => router.push('/feedback')} />

      </SectionCard>

      <SectionCard icon={Scale} tint={4} title={t('settings.legal')}>
      {(['terms', 'privacy_notice', 'cross_border_transfer'] as const).map((doc) => (
        <Button
          key={doc}
          variant="ghost"
          fullWidth={false}
          label={t(`legal.${doc}.title`)}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc } })}
        />
      ))}

      </SectionCard>

      <SectionCard icon={UserRound} tint={0} title={t('settings.account')}>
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
      </SectionCard>

      <SectionCard icon={Download} tint={2} title={t('account.dataTitle')}>
        <Text tone="secondary">{t('account.exportHint')}</Text>
        {exportData.error ? <InlineMessage tone="danger" text={t(errorKey(exportData.error))} /> : null}
        <Button label={t('account.export')} variant="secondary" fullWidth={false} loading={exportData.isPending} onPress={() => exportData.mutate()} />
        <Text tone="secondary">{t('account.deleteHint')}</Text>
        {deleteAccount.error ? <InlineMessage tone="danger" text={t(errorKey(deleteAccount.error))} /> : null}
        <Button
          label={t('account.delete')}
          variant="danger"
          loading={deleteAccount.isPending}
          onPress={() =>
            Alert.alert(t('account.deleteConfirmTitle'), t('account.deleteConfirmBody'), [
              { text: t('common.cancel'), style: 'cancel' },
              // A copy first: the user comes back here and taps "Hesabımı sil" again when ready.
              { text: t('account.exportFirst'), onPress: () => exportData.mutate() },
              {
                text: t('account.deleteContinue'),
                style: 'destructive',
                onPress: () =>
                  Alert.alert(t('account.deleteFinalTitle'), t('account.deleteFinalBody'), [
                    { text: t('common.cancel'), style: 'cancel' },
                    { text: t('account.deleteFinal'), style: 'destructive', onPress: () => deleteAccount.mutate() },
                  ]),
              },
            ])
          }
        />
      </SectionCard>
      <Text variant="caption" tone="secondary" align="center">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '-' })}
      </Text>
    </Screen>
  );
}
