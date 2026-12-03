import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, EmptyState, ErrorState, LoadingState, Screen, SectionTitle, Text } from '../components/ui';
import { AlertCard } from '../features/alerts/AlertCard';
import { useAreaAlerts } from '../features/alerts/api';
import { useIsModerator } from '../features/emergencyPoints/api';
import type { Bbox } from '../features/places/geo';
import { errorKey } from '../lib/errors';
import { LocateFixed, Map as MapIcon, ShieldCheck } from 'lucide-react-native';

const num = (v: string | undefined) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

/** Alerts for my position and the map area I was looking at (opened from the map banner). */
export default function AlertsScreen() {
  const { t: tr } = useTranslation();
  const p = useLocalSearchParams<{ lng?: string; lat?: string; bbox?: string; clng?: string; clat?: string }>();
  const lng = num(p.lng);
  const lat = num(p.lat);
  const me = lng !== null && lat !== null ? { lng, lat } : null;
  const parts = (p.bbox ?? '').split(',').map(Number);
  const bbox: Bbox | null = parts.length === 4 && parts.every(Number.isFinite) ? [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 0] : null;
  const isMod = useIsModerator();
  const alerts = useAreaAlerts(me, bbox);

  const mine = (alerts.data ?? []).filter((a) => a.at_me);
  const around = (alerts.data ?? []).filter((a) => !a.at_me);
  return (
    <Screen>
      {isMod ? (
        <Button
          label={tr('alerts.add')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/alert-edit', params: { lng: p.clng ?? '', lat: p.clat ?? '' } })}
        />
      ) : null}
      {alerts.isPending ? <LoadingState /> : null}
      {alerts.isError ? <ErrorState messageKey={errorKey(alerts.error)} onRetry={() => void alerts.refetch()} /> : null}
      {alerts.isSuccess && alerts.data.length === 0 ? <EmptyState icon={ShieldCheck} title={tr('alerts.emptyTitle')} body={tr('alerts.emptyBody')} /> : null}
      {mine.length > 0 ? <SectionTitle icon={LocateFixed} title={tr('alerts.atMe')} tint={1} /> : null}
      {mine.map((a) => (
        <AlertCard key={a.id} alert={a} canEdit={isMod} />
      ))}
      {around.length > 0 ? <SectionTitle icon={MapIcon} title={tr('alerts.inView')} tint={2} /> : null}
      {around.map((a) => (
        <AlertCard key={a.id} alert={a} canEdit={isMod} />
      ))}
      <Text variant="caption" tone="secondary">
        {tr('alerts.weatherNote')}
      </Text>
      <Button label={tr('alerts.weatherButton')} variant="ghost" onPress={() => router.push({ pathname: '/weather', params: { source: 'map' } })} />
    </Screen>
  );
}
