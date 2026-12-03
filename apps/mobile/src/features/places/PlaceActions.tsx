import { router } from 'expo-router';
import { Bookmark, BookmarkCheck, CircleCheck, Navigation, Route, Send, Share2, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Platform, Pressable, Share, View } from 'react-native';
import { InlineMessage, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { directionsUrl, shareMessage } from './directions';
import { useMyPlaceState, useToggleMyPlace } from './interactions';

function Action({ icon: Icon, label, active, busy, tint = 0, onPress }: { icon: LucideIcon; label: string; active?: boolean; busy?: boolean; tint?: number; onPress: () => void }) {
  const t = useTheme();
  const c = t.colors.tints[tint % t.colors.tints.length] ?? { bg: t.colors.primarySoft, fg: t.colors.primary };
  const color = active ? t.colors.textOnPrimary : c.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={active === undefined ? { busy } : { selected: active, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 58,
        alignItems: 'center',
        justifyContent: 'center',
        gap: t.spacing.xxs,
        paddingVertical: t.spacing.xs,
        borderRadius: t.radius.card,
        borderWidth: 1,
        borderColor: active ? t.colors.primary : c.bg,
        backgroundColor: active ? t.colors.primary : c.bg,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {busy ? <ActivityIndicator color={color} /> : <Icon size={22} color={color} />}
      <Text variant="caption" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color, paddingHorizontal: 2 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Save / visited / directions / share for a place. */
export function PlaceActions({ placeId, name, lat, lng }: { placeId: string; name: string; lat: number; lng: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const mine = useMyPlaceState(placeId);
  const save = useToggleMyPlace('saved');
  const visit = useToggleMyPlace('visited');
  const saved = mine.data?.saved ?? false;
  const visited = mine.data?.visited ?? false;
  const error = save.error ?? visit.error;

  return (
    <View style={{ gap: t.spacing.xs }}>
      <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
        <Action
          icon={saved ? BookmarkCheck : Bookmark}
          label={saved ? tr('place.actions.saved') : tr('place.actions.save')}
          active={saved}
          busy={mine.isPending || save.isPending}
          onPress={() => save.mutate({ placeId, on: !saved })}
        />
        <Action
          icon={CircleCheck}
          label={tr('place.actions.visited')}
          active={visited}
          busy={mine.isPending || visit.isPending}
          onPress={() => visit.mutate({ placeId, on: !visited })}
        />
        <Action icon={Navigation} tint={1} label={tr('place.actions.directions')} onPress={() => void Linking.openURL(directionsUrl(Platform.OS, { lat, lng }))} />
        <Action
          icon={Route}
          tint={2}
          label={tr('place.actions.route')}
          onPress={() => router.push({ pathname: '/route-pick', params: { placeId, name, lng: String(lng), lat: String(lat) } })}
        />
        <Action icon={Send} tint={4} label={tr('place.actions.message')} onPress={() => router.push({ pathname: '/send-place', params: { placeId, name } })} />
        <Action icon={Share2} tint={3} label={tr('place.actions.share')} onPress={() => void Share.share({ message: shareMessage(name, { lat, lng }) })} />
      </View>
      {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
    </View>
  );
}
