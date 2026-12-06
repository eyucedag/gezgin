import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Text, floatCardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { GuestPrompt } from '../auth/GuestPrompt';
import { EmergencyPointCard } from '../emergencyPoints/EmergencyPointCard';
import { SearchPinCard } from '../geocode/SearchPinCard';
import { useSearchPin } from '../geocode/photon';
import type { MapFriend } from '../map/bridge';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';

type EmergencyCardPoint = Parameters<typeof EmergencyPointCard>[0]['point'];

/**
 * Bottom card for what is selected on the map (emergency point, friend, searched location) or the guest
 * sign-in prompt. The place sheet is separate (it is a draggable sheet, not a card).
 */
export function MapSelectionCard(props: {
  hidden: boolean;
  placeOpen: boolean;
  emergencyPoint: EmergencyCardPoint | null;
  friend: MapFriend | null;
  guest: boolean;
  guestHint: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onCloseGuestHint: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const searchPin = useSearchPin((s) => s.pin);
  const clearSearchPin = useSearchPin((s) => s.setPin);
  const { hidden, friend } = props;
  return (
    <>
      {props.emergencyPoint && !hidden ? <EmergencyPointCard point={props.emergencyPoint} onClose={props.onClose} /> : null}
      {friend && !hidden ? (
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
            borderWidth: 1,
            borderColor: t.colors.border,
            ...floatCardShadow,
          }}
        >
          <Text variant="bodyStrong" numberOfLines={1}>
            {tr('map.friendSharing', { name: friend.label })}
          </Text>
          <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
            <Button
              label={tr('map.friendProfile')}
              fullWidth={false}
              onPress={() => {
                const username = friend.username;
                props.onClose();
                router.push({ pathname: '/u/[username]', params: { username } });
              }}
            />
            <Button label={tr('common.close')} variant="ghost" fullWidth={false} onPress={props.onClose} />
          </View>
        </View>
      ) : null}
      {searchPin && !props.placeOpen && !hidden ? (
        <SearchPinCard pin={searchPin} canAdd={!props.guest} isAdmin={props.isAdmin} onClose={() => clearSearchPin(null)} />
      ) : null}
      {props.guest && props.guestHint ? (
        <View style={{ position: 'absolute', left: t.spacing.md, right: t.spacing.md, bottom: INFO_STRIP_HEIGHT + t.spacing.lg }}>
          <GuestPrompt compact onClose={props.onCloseGuestHint} />
        </View>
      ) : null}
    </>
  );
}
