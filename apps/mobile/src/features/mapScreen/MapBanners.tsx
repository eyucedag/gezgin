import { TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, View } from 'react-native';
import { Button, InlineMessage, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import type { AlertSeverity } from '@gezgin/shared';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';

/** Messages above the info strip: load errors, area alerts, emergency-layer hints, filter hints. */
export function MapBanners(props: {
  pickingAny: boolean;
  placesError: unknown;
  alertLevel: AlertSeverity | null;
  alertTitles: string[];
  onOpenAlerts: () => void;
  emergencyTooFar: boolean;
  emergencyError: unknown;
  canAddEmergencyHere: boolean;
  onAddEmergencyHere: () => void;
  filterEmpty: boolean;
  showChooseHint: boolean;
  satelliteError: number | null;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { alertLevel, alertTitles } = props;
  const fill = alertLevel === 'danger' ? t.colors.danger : alertLevel === 'warning' ? t.colors.warning : t.colors.primary;
  // Text colour paired with each fill (light and dark theme).
  const ink = alertLevel === 'danger' ? t.colors.onDanger : alertLevel === 'warning' ? t.colors.onWarning : t.colors.textOnPrimary;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 80, right: 80, bottom: INFO_STRIP_HEIGHT + t.spacing.lg, gap: t.spacing.xs }}>
      {props.placesError ? <InlineMessage tone="danger" text={tr(errorKey(props.placesError))} /> : null}
      {alertLevel && !props.pickingAny ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('alerts.bannerA11y', { count: alertTitles.length })}
          onPress={props.onOpenAlerts}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.spacing.xs,
            paddingHorizontal: t.spacing.sm,
            minHeight: 40,
            borderRadius: t.radius.chip,
            backgroundColor: fill,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <TriangleAlert size={16} color={ink} />
          <Text variant="label" numberOfLines={1} style={{ color: ink, flex: 1 }}>
            {alertTitles.length === 1 ? (alertTitles[0] ?? '') : tr('alerts.banner', { count: alertTitles.length })}
          </Text>
        </Pressable>
      ) : null}
      {props.emergencyTooFar ? <InlineMessage tone="secondary" text={tr('emergencyLayer.zoomIn')} /> : null}
      {props.emergencyError ? <InlineMessage tone="danger" text={tr(errorKey(props.emergencyError))} /> : null}
      {props.canAddEmergencyHere ? <Button label={tr('emergencyLayer.addHere')} variant="secondary" fullWidth={false} onPress={props.onAddEmergencyHere} /> : null}
      {props.satelliteError !== null ? <InlineMessage tone="danger" text={tr('map.baseMode.satelliteFailed', { code: props.satelliteError || tr('search.noConnection') })} /> : null}
      {props.filterEmpty ? <InlineMessage tone="secondary" text={tr('filters.noResults')} /> : null}
      {props.showChooseHint ? <InlineMessage tone="secondary" text={tr('filters.chooseHint')} /> : null}
    </View>
  );
}

/** Location permission / availability message at the top of the map. */
export function LocationMessage({ messageKey, blocked }: { messageKey: string | undefined; blocked: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  if (!messageKey) return null;
  return (
    <View style={{ position: 'absolute', top: 64, left: t.spacing.md, right: 80, gap: t.spacing.xs }}>
      <InlineMessage tone="danger" text={tr(messageKey)} />
      {blocked ? <Button label={tr('map.location.openSettings')} variant="secondary" fullWidth={false} onPress={() => void Linking.openSettings()} /> : null}
    </View>
  );
}
