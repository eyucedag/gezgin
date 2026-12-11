import { localeTag } from '../lib/i18n';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Avatar, Button, Chip, InlineMessage, LoadingState, Screen, Text } from '../components/ui';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../features/map/focusStore';
import { avatarPublicUrl } from '../features/profile/api';
import { SHARE_MINUTES, useMutualFollowers, useMyShares, useSharedWithMe, useStartShare, useStopShare, type ShareMinutes, type SharePrecision } from '../features/sharing/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Start / stop sharing my location; see who shares with me. Off by default. */
export default function LocationSharing() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const mutual = useMutualFollowers();
  const mine = useMyShares();
  const withMe = useSharedWithMe();
  const startShare = useStartShare();
  const stopShare = useStopShare();
  const focus = useMapFocus((s) => s.focus);
  const [chosen, setChosen] = useState<string[]>([]);
  const [minutes, setMinutes] = useState<ShareMinutes>(60);
  const [precision, setPrecision] = useState<SharePrecision>('approximate');
  const [error, setError] = useState<string | null>(null);
  const time = new Intl.DateTimeFormat(localeTag(i18n.language), { timeStyle: 'short' });
  if (mutual.isPending || mine.isPending) return <LoadingState />;

  const start = async () => {
    setError(null);
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return setError('sharing.needPermission');
    startShare.mutate({ viewers: chosen, minutes, precision }, { onSuccess: () => setChosen([]), onError: (e) => setError(errorKey(e)) });
  };

  return (
    <Screen>
      <Text tone="secondary">{tr('sharing.intro')}</Text>
      <InlineMessage tone="secondary" text={tr('sharing.foreground')} />

      <Text variant="heading">{tr('sharing.active')}</Text>
      {(mine.data ?? []).length === 0 ? <Text tone="secondary">{tr('sharing.none')}</Text> : null}
      {(mine.data ?? []).map((s) => (
        <View key={s.viewer_id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
          <Avatar uri={avatarPublicUrl(s.avatar_path)} name={s.display_name} size={36} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{s.display_name}</Text>
            <Text variant="caption" tone="secondary">
              {tr('sharing.until', { time: time.format(new Date(s.expires_at)), precision: tr(`sharing.${s.precision_level}`) })}
            </Text>
          </View>
          <Button label={tr('sharing.stop')} variant="ghost" fullWidth={false} disabled={stopShare.isPending} onPress={() => stopShare.mutate(s.viewer_id)} />
        </View>
      ))}
      {(mine.data ?? []).length > 1 ? <Button label={tr('sharing.stopAll')} variant="danger" onPress={() => stopShare.mutate(null)} /> : null}
      {stopShare.isError ? <InlineMessage tone="danger" text={tr('sharing.stopError')} /> : null}

      <Text variant="heading">{tr('sharing.people')}</Text>
      {(mutual.data ?? []).length === 0 ? <Text tone="secondary">{tr('sharing.noMutual')}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {(mutual.data ?? []).map((p) => (
          <Chip key={p.id} label={p.display_name} selected={chosen.includes(p.id)} onToggle={() => setChosen((c) => (c.includes(p.id) ? c.filter((x) => x !== p.id) : [...c, p.id]))} />
        ))}
      </View>
      {(mutual.data ?? []).length > 0 ? (
        <>
          <Text variant="label" tone="secondary">
            {tr('sharing.duration')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
            {SHARE_MINUTES.map((m) => (
              <Chip key={m} label={tr(`sharing.minutes.${m}`)} selected={minutes === m} onToggle={() => setMinutes(m)} />
            ))}
          </View>
          <Text variant="label" tone="secondary">
            {tr('sharing.precision')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
            <Chip label={tr('sharing.approximate')} selected={precision === 'approximate'} onToggle={() => setPrecision('approximate')} />
            <Chip label={tr('sharing.exact')} selected={precision === 'exact'} onToggle={() => setPrecision('exact')} />
          </View>
          <Button label={tr('sharing.start')} disabled={chosen.length === 0} loading={startShare.isPending} onPress={() => void start()} />
        </>
      ) : null}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}

      <Text variant="heading">{tr('sharing.withMe')}</Text>
      {(withMe.data ?? []).length === 0 ? <Text tone="secondary">{tr('sharing.withMeNone')}</Text> : null}
      {(withMe.data ?? []).map((s) => (
        <View key={s.owner_id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
          <Avatar uri={avatarPublicUrl(s.avatar_path)} name={s.display_name} size={36} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{s.display_name}</Text>
            <Text variant="caption" tone="secondary">
              {s.updated_at ? tr('sharing.lastSeen', { time: time.format(new Date(s.updated_at)) }) : tr('sharing.noPositionYet')} · {tr(`sharing.${s.precision_level}`)}
            </Text>
          </View>
          {s.lng !== null && s.lat !== null ? (
            <Button
              label={tr('sharing.showOnMap')}
              variant="secondary"
              fullWidth={false}
              onPress={() => {
                focus({ center: [s.lng as number, s.lat as number], zoom: s.precision_level === 'exact' ? PLACE_FOCUS_ZOOM : 13 });
                router.navigate('/');
              }}
            />
          ) : null}
        </View>
      ))}
    </Screen>
  );
}
