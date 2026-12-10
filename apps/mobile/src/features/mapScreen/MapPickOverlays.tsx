import { router } from 'expo-router';
import { Crosshair } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Text, cardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import type { ChatPickTarget } from '../messages/pickStore';
import { ChatPickBar } from '../messages/ChatPickBar';
import { useRouteDraft } from '../routes/draftStore';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';

/** Centre crosshair + bottom panel used by every "pick a point on the map" mode. */
function PickPanel({ hint, children }: { hint: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Crosshair size={40} color={t.colors.primary} strokeWidth={2.5} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: t.spacing.md,
          right: t.spacing.md,
          bottom: INFO_STRIP_HEIGHT + t.spacing.lg,
          padding: t.spacing.md,
          gap: t.spacing.sm,
          borderRadius: t.radius.card,
          backgroundColor: t.colors.surfaceRaised,
          ...cardShadow(t.scheme),
        }}
      >
        <Text tone="secondary">{hint}</Text>
        {children}
      </View>
    </>
  );
}

/**
 * Point-picking modes on the map: a new place ("add here"), a route stop (from the route editor) and a
 * location for a chat. The place picker wins over the others.
 */
export function MapPickOverlays(props: {
  picking: boolean;
  routePicking: boolean;
  chatPick: ChatPickTarget | null;
  getCenter: () => [number, number];
  onConfirmPlace: () => void;
  onCancelPlace: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const stopCount = useRouteDraft((s) => s.draft.stops.length);
  const { picking, routePicking, chatPick } = props;
  if (picking) {
    return (
      <PickPanel hint={tr('place.pick.hint')}>
        <Button label={tr('place.pick.confirm')} onPress={props.onConfirmPlace} />
        <Button label={tr('common.cancel')} variant="ghost" onPress={props.onCancelPlace} />
      </PickPanel>
    );
  }
  if (routePicking) {
    return (
      <PickPanel hint={tr('routes.pickHint')}>
        <Button
          label={tr('routes.searchPoint')}
          variant="secondary"
          onPress={() => {
            const [lng, lat] = props.getCenter();
            router.push({ pathname: '/search', params: { lng: String(lng), lat: String(lat), from: 'map', routePick: '1' } });
          }}
        />
        <Button
          label={tr('routes.pickConfirm')}
          onPress={() => {
            const [lng, lat] = props.getCenter();
            const st = useRouteDraft.getState();
            const name = st.pickTarget === 'start' ? tr('routes.start') : st.pickTarget === 'end' ? tr('routes.end') : tr('routes.stopN', { n: Math.max(1, stopCount - (st.hasEnd ? 1 : 0)) });
            st.addPicked({ name, stopType: 'waypoint', placeId: null, lng, lat, note: '' });
            st.setPicking(false);
            router.push('/route-edit');
          }}
        />
        <Button
          label={tr('common.cancel')}
          variant="ghost"
          onPress={() => {
            useRouteDraft.getState().setPicking(false);
            router.push('/route-edit');
          }}
        />
      </PickPanel>
    );
  }
  if (chatPick) return <ChatPickBar target={chatPick} getCenter={props.getCenter} bottom={INFO_STRIP_HEIGHT + t.spacing.lg} />;
  return null;
}
