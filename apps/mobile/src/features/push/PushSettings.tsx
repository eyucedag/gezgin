import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';
import { BellRing } from 'lucide-react-native';
import { Button, Checkbox, InlineMessage, SectionTitle, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useIsAdmin } from '../places/api';
import type { ProfileRow } from '../../lib/database.types';
import { useUpdatePrivacy } from '../profile/api';
import { enablePush } from './push';
import { usePushPermission, useRefreshPushPermission } from './usePush';

const CATEGORIES = ['messages', 'follows', 'comments', 'places', 'location', 'admin'] as const;

/** Settings → "Telefon bildirimleri": turn on for this phone, choose categories, hide message text. */
export function PushSettings({ profile }: { profile: ProfileRow }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const permission = usePushPermission();
  const refresh = useRefreshPushPermission();
  const update = useUpdatePrivacy();
  const isAdmin = useIsAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const raw = (profile.push_prefs ?? {}) as Record<string, unknown>;
  const prefs: Record<string, boolean> = Object.fromEntries(Object.entries(raw).filter((e): e is [string, boolean] => typeof e[1] === 'boolean'));

  const enable = async () => {
    setBusy(true);
    setError(null);
    try {
      await enablePush();
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setBusy(false);
      void refresh();
    }
  };

  return (
    <View style={{ gap: t.spacing.sm }}>
      <SectionTitle icon={BellRing} tint={2} title={tr('settings.push')} />
      {permission.data === 'unsupported' ? <InlineMessage tone="secondary" text={tr('settings.pushUnsupported')} /> : null}
      {permission.data === 'granted' ? <Text tone="secondary">{tr('settings.pushOn')}</Text> : null}
      {permission.data === 'undetermined' ? <Button label={tr('settings.pushEnable')} loading={busy} onPress={() => void enable()} /> : null}
      {permission.data === 'denied' ? (
        <>
          <InlineMessage tone="secondary" text={tr('settings.pushDenied')} />
          <Button label={tr('settings.pushOpenSettings')} variant="secondary" onPress={() => void Linking.openSettings()} />
        </>
      ) : null}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      {permission.data !== 'unsupported' ? (
        <>
          <Text variant="label" tone="secondary">
            {tr('settings.pushCategories')}
          </Text>
          {CATEGORIES.filter((c) => c !== 'admin' || isAdmin).map((c) => (
            <Checkbox
              key={c}
              label={tr(`settings.pushCat.${c}`)}
              checked={prefs[c] !== false}
              onChange={(v) => update.mutate({ push_prefs: { ...prefs, [c]: v } })}
            />
          ))}
          <Checkbox label={tr('settings.pushPreview')} checked={profile.push_show_preview} onChange={(v) => update.mutate({ push_show_preview: v })} />
          <Text variant="caption" tone="secondary">
            {tr('settings.pushPreviewHint')}
          </Text>
          {update.error ? <InlineMessage tone="danger" text={tr(errorKey(update.error))} /> : null}
        </>
      ) : null}
    </View>
  );
}
