import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';
import { Button, InlineMessage, Text, floatCardShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { directionsUrl } from '../places/directions';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';
import { useDeleteEmergencyPoint, useIsModerator, type EmergencyPoint } from './api';

/** Card for a tapped emergency point: name, kind, call, directions; moderators can edit or delete it. */
export function EmergencyPointCard({ point, onClose }: { point: EmergencyPoint; onClose: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const isMod = useIsModerator();
  const del = useDeleteEmergencyPoint();
  const confirmDelete = () =>
    Alert.alert(tr('emergencyLayer.deleteTitle'), tr('emergencyLayer.deleteBody', { name: point.name }), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('emergencyLayer.delete'), style: 'destructive', onPress: () => del.mutate(point.id, { onSuccess: onClose }) },
    ]);
  return (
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
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: t.spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading" accessibilityRole="header">
            {point.name}
          </Text>
          <Text tone="secondary">{tr(`emergencyLayer.kinds.${point.kind}`)}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('common.close')} onPress={onClose} hitSlop={8} style={{ padding: t.spacing.xxs }}>
          <X size={22} color={t.colors.textSecondary} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}>
        {point.phone ? (
          <Button label={tr('emergencyLayer.callPhone', { phone: point.phone })} fullWidth={false} onPress={() => void Linking.openURL(`tel:${point.phone?.replace(/[^0-9+]/g, '')}`)} />
        ) : null}
        <Button
          label={tr('place.actions.directions')}
          variant="secondary"
          fullWidth={false}
          onPress={() => void Linking.openURL(directionsUrl(Platform.OS, { lat: point.lat, lng: point.lng }))}
        />
      </View>
      {isMod ? (
        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
          <Button
            label={tr('emergencyLayer.edit')}
            variant="ghost"
            fullWidth={false}
            onPress={() =>
              router.push({
                pathname: '/emergency-point',
                params: { id: point.id, kind: point.kind, name: point.name, phone: point.phone ?? '', lng: String(point.lng), lat: String(point.lat) },
              })
            }
          />
          <Button label={tr('emergencyLayer.delete')} variant="ghost" fullWidth={false} loading={del.isPending} onPress={confirmDelete} />
        </View>
      ) : null}
      {del.isError ? <InlineMessage tone="danger" text={tr(errorKey(del.error))} /> : null}
      <Text variant="caption" tone="secondary">
        {tr('emergencyLayer.source')}
      </Text>
    </View>
  );
}
