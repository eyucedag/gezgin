import { Download, Languages, LifeBuoy, Lock, Palette, Scale, UserRound } from 'lucide-react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Alert, Pressable } from 'react-native';
import { Button, Checkbox, Chip, InfoRow, InlineMessage, Screen, Text, SectionCard } from '../components/ui';
import { useMyProfile, useUpdatePrivacy } from '../features/profile/api';
import { signOut } from '../features/auth/api';
import { confirmDeleteAccount } from '../features/account/confirmDelete';
import { useAuthStore } from '../features/auth/authStore';
import { useLanguageStore, type LanguagePreference } from '../features/app/languageStore';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';
import { THEME_NAMES, themes } from '@gezgin/design-tokens';
import { useThemeStore, type ThemePreference } from '../theme/themeStore';
import { PushSettings } from '../features/push/PushSettings';
import { useDeleteAccount, useExportMyData } from '../features/account/api';

const LANGUAGES: LanguagePreference[] = ['system', 'tr', 'en'];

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
  const language = useLanguageStore((s) => s.preference);
  const setLanguage = useLanguageStore((s) => s.setPreference);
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
      <SectionCard dense icon={Palette} tint={3} title={t('settings.appearance')}>
      <View style={{ flexDirection: 'row', gap: th.spacing.xxs }} accessibilityRole="radiogroup">
        {THEMES.map((o) => (
          <Chip key={o.value} label={t(o.key)} selected={preference === o.value} onToggle={() => setPreference(o.value)} />
        ))}
      </View>
      <Text variant="label">{t('settings.colorTheme')}</Text>
      <View style={{ flexDirection: 'row', gap: th.spacing.xxs }} accessibilityRole="radiogroup">
        {THEME_NAMES.map((n) => {
          const on = palette === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t(`settings.themes.${n}`)}
              onPress={() => setPalette(n)}
              hitSlop={6}
              style={{ flex: 1, alignItems: 'center' }}
            >
              {/* Swatch: the theme's header and primary colours for the current light/dark mode, so it matches what the app shows. */}
              <View
                style={{ width: '100%', maxWidth: 38, aspectRatio: 1, padding: 2, borderRadius: 999, borderWidth: 2, borderColor: on ? th.colors.primary : 'transparent' }}
              >
                <View style={{ flex: 1, flexDirection: 'row', borderRadius: 999, overflow: 'hidden', borderWidth: 1, borderColor: th.colors.border }}>
                  <View style={{ flex: 1, backgroundColor: themes[n][th.scheme].header }} />
                  <View style={{ flex: 1, backgroundColor: themes[n][th.scheme].primary }} />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
      </SectionCard>

      <SectionCard dense icon={Lock} tint={1} title={t('settings.privacy')}>
      {p ? (
        <View style={{ gap: th.spacing.xxs }}>
          <InfoRow info={t(p.visibility === 'private' ? 'settings.profilePrivateHint' : 'settings.profilePublicHint')}>
            <View style={{ flexDirection: 'row', gap: th.spacing.xxs }} accessibilityRole="radiogroup">
              <Chip label={t('settings.profilePublic')} selected={p.visibility !== 'private'} onToggle={() => privacy.mutate({ visibility: 'public' })} />
              <Chip label={t('settings.profilePrivate')} selected={p.visibility === 'private'} onToggle={() => privacy.mutate({ visibility: 'private' })} />
            </View>
          </InfoRow>
          <Checkbox compact label={t('settings.showOnline')} checked={p.show_online} onChange={(v) => privacy.mutate({ show_online: v })} />
          <Checkbox compact label={t('settings.showAge')} checked={p.show_age} onChange={(v) => privacy.mutate({ show_age: v })} />
          <Checkbox compact label={t('settings.showTravelStats')} checked={p.show_travel_stats} onChange={(v) => privacy.mutate({ show_travel_stats: v })} />
          <Text variant="label" tone="secondary">
            {t('settings.messages')}
          </Text>
          <InfoRow info={t(p.messaging_policy === 'everyone' ? 'settings.messageRequestsOn' : 'settings.messageRequestsOff')}>
            <Checkbox
              compact
              label={t('settings.messageRequestsAllowed')}
              checked={p.messaging_policy === 'everyone'}
              onChange={(v) => privacy.mutate({ messaging_policy: v ? 'everyone' : 'nobody' })}
            />
          </InfoRow>
          <InfoRow info={t('settings.readReceiptsHint')}>
            <Checkbox compact label={t('settings.readReceipts')} checked={p.show_read_receipts} onChange={(v) => privacy.mutate({ show_read_receipts: v })} />
          </InfoRow>
          {privacy.error ? <InlineMessage tone="danger" text={t(errorKey(privacy.error))} /> : null}
          <Button label={t('settings.blocked')} variant="secondary" fullWidth={false} onPress={() => router.push('/blocked')} />
        </View>
      ) : null}

      </SectionCard>

      {p ? <PushSettings profile={p} /> : null}


      <SectionCard dense icon={Languages} tint={0} title={t('settings.language')}>
      <View style={{ flexDirection: 'row', gap: th.spacing.xxs }} accessibilityRole="radiogroup">
        {LANGUAGES.map((l) => (
          <Chip key={l} label={t(`settings.languages.${l}`)} selected={language === l} onToggle={() => setLanguage(l)} />
        ))}
      </View>
      <Text variant="caption" tone="secondary">
        {t('settings.languageContentNote')}
      </Text>

      </SectionCard>

      <SectionCard dense icon={LifeBuoy} tint={2} title={t('settings.help')}>
      <Button label={t('settings.feedback')} variant="secondary" fullWidth={false} onPress={() => router.push('/feedback')} />
      <Button label={t('settings.tour')} variant="ghost" fullWidth={false} onPress={() => router.push('/tour')} />

      </SectionCard>

      <SectionCard dense icon={Scale} tint={4} title={t('settings.legal')}>
      {(['terms', 'privacy_notice', 'cross_border_transfer'] as const).map((doc) => (
        <Button
          key={doc}
          variant="ghost"
          fullWidth={false}
          label={t(`legal.${doc}.title`)}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc } })}
        />
      ))}
      <Button variant="ghost" fullWidth={false} label={t('kvkk.consents.title')} onPress={() => router.push('/consents')} />
      <Button variant="ghost" fullWidth={false} label={t('kvkk.requests.title')} onPress={() => router.push('/data-requests')} />

      </SectionCard>

      <SectionCard dense icon={UserRound} tint={0} title={t('settings.account')}>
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

      <SectionCard dense icon={Download} tint={2} title={t('account.dataTitle')}>
        {exportData.error ? <InlineMessage tone="danger" text={t(errorKey(exportData.error))} /> : null}
        <InfoRow info={t('account.exportHint')}>
          <Button label={t('account.export')} variant="secondary" fullWidth={false} loading={exportData.isPending} onPress={() => exportData.mutate()} />
        </InfoRow>
        {deleteAccount.error ? <InlineMessage tone="danger" text={t(errorKey(deleteAccount.error))} /> : null}
        <InfoRow info={t('account.deleteHint')}>
        <Button
          label={t('account.delete')}
          variant="danger"
          loading={deleteAccount.isPending}
          onPress={() => confirmDeleteAccount(t, { exportData: () => exportData.mutate(), deleteAccount: () => deleteAccount.mutate() })}
        />
        </InfoRow>
      </SectionCard>
      <Text variant="caption" tone="secondary" align="center">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '-' })}
      </Text>
    </Screen>
  );
}
