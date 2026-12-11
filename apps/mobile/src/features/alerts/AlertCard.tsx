import { localeTag } from '../../lib/i18n';
import { router } from 'expo-router';
import { Info, TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Text, cardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { useDeleteAreaAlert, type AreaAlert } from './api';

/** One area alert: level, title, text, area and end time; moderators can edit or delete it. */
export function AlertCard({ alert, canEdit }: { alert: AreaAlert; canEdit: boolean }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const del = useDeleteAreaAlert();
  const color = alert.severity === 'danger' ? t.colors.danger : alert.severity === 'warning' ? t.colors.warning : t.colors.primary;
  const Icon = alert.severity === 'info' ? Info : TriangleAlert;
  const ends = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(alert.ends_at));
  const area = alert.area_label ?? tr('alerts.radiusArea', { km: alert.radius_km ?? 0 });
  return (
    <View
      style={{
        padding: t.spacing.md,
        gap: t.spacing.xs,
        borderRadius: t.radius.card,
        backgroundColor: t.colors.surface,
        borderLeftWidth: 4,
        borderLeftColor: color,
        ...cardShadow(t.scheme),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
        <Icon size={18} color={color} />
        <Text variant="label" style={{ color }}>
          {tr(`alerts.severity.${alert.severity}`)}
        </Text>
      </View>
      <Text variant="bodyStrong">{alert.title}</Text>
      {alert.body ? <Text>{alert.body}</Text> : null}
      <Text variant="caption" tone="secondary">
        {tr('alerts.meta', { area, ends })}
      </Text>
      {canEdit ? (
        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
          <Button
            label={tr('alerts.edit')}
            variant="ghost"
            fullWidth={false}
            onPress={() =>
              router.push({
                pathname: '/alert-edit',
                params: {
                  id: alert.id,
                  title: alert.title,
                  body: alert.body,
                  severity: alert.severity,
                  provinces: (alert.province_codes ?? []).join(','),
                  lng: alert.lng === null ? '' : String(alert.lng),
                  lat: alert.lat === null ? '' : String(alert.lat),
                  radius: alert.radius_km === null ? '' : String(alert.radius_km),
                },
              })
            }
          />
          <Button
            label={tr('alerts.delete')}
            variant="ghost"
            fullWidth={false}
            loading={del.isPending}
            onPress={() =>
              Alert.alert(tr('alerts.deleteTitle'), alert.title, [
                { text: tr('common.cancel'), style: 'cancel' },
                { text: tr('alerts.delete'), style: 'destructive', onPress: () => del.mutate(alert.id) },
              ])
            }
          />
        </View>
      ) : null}
    </View>
  );
}
