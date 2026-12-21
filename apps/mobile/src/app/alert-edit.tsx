import { ALERT_SEVERITIES, type AlertSeverity } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ChipGroup, InlineMessage, LoadingState, Screen, Text, TextField, useSavedNotice } from '../components/ui';
import { useProvinces, useSaveAreaAlert } from '../features/alerts/api';
import { useIsModerator } from '../features/places/api';
import { errorKey } from '../lib/errors';

const RADII = ['5', '10', '25', '50', '100'] as const;
const DURATIONS = ['6', '24', '72', '168', '720'] as const; // hours
type AreaMode = 'provinces' | 'circle';

/** Moderators / admins: publish or edit an alert for provinces or a circle around the map centre. */
export default function AlertEditScreen() {
  const { t: tr } = useTranslation();
  const p = useLocalSearchParams<{ id?: string; title?: string; body?: string; severity?: string; provinces?: string; lng?: string; lat?: string; radius?: string }>();
  const isMod = useIsModerator();
  const provinces = useProvinces();
  const save = useSaveAreaAlert();
  const lng = p.lng ? Number(p.lng) : NaN;
  const lat = p.lat ? Number(p.lat) : NaN;
  const hasPoint = Number.isFinite(lng) && Number.isFinite(lat);
  const initialProvinces = (p.provinces ?? '').split(',').filter(Boolean);
  const [title, setTitle] = useState(p.title ?? '');
  const [body, setBody] = useState(p.body ?? '');
  const [severity, setSeverity] = useState<AlertSeverity>((ALERT_SEVERITIES as readonly string[]).includes(p.severity ?? '') ? (p.severity as AlertSeverity) : 'warning');
  const [mode, setMode] = useState<AreaMode>(initialProvinces.length > 0 || !hasPoint ? 'provinces' : 'circle');
  const [codes, setCodes] = useState<string[]>(initialProvinces);
  const [radius, setRadius] = useState<(typeof RADII)[number]>((RADII as readonly string[]).includes(p.radius ?? '') ? (p.radius as (typeof RADII)[number]) : '25');
  const [hours, setHours] = useState<(typeof DURATIONS)[number]>('24');

  // Editing an existing alert stays on this screen after saving; publishing a new one goes back.
  const signature = JSON.stringify([title, body, severity, mode, codes, radius, hours]);
  const [savedSignature, setSavedSignature] = useState(signature);
  const { notice, markSaved } = useSavedNotice(signature !== savedSignature);

  if (!isMod) return <Screen><InlineMessage tone="danger" text={tr('alerts.modsOnly')} /></Screen>;
  const names = new Map((provinces.data ?? []).map((x) => [x.code, x.name_tr]));
  const areaOk = mode === 'provinces' ? codes.length > 0 : hasPoint;
  const ok = title.trim().length >= 3 && areaOk;
  const last = <T,>(next: T[]) => next[next.length - 1];
  return (
    <Screen>
      <TextField label={tr('alerts.titleLabel')} value={title} onChangeText={setTitle} maxLength={80} />
      <TextField label={tr('alerts.bodyLabel')} value={body} onChangeText={setBody} maxLength={500} multiline />
      <ChipGroup label={tr('alerts.severityLabel')} options={ALERT_SEVERITIES} value={[severity]} onChange={(n) => setSeverity(last(n) ?? severity)} getLabel={(s) => tr(`alerts.severity.${s}`)} />
      <ChipGroup
        label={tr('alerts.areaLabel')}
        options={hasPoint ? (['provinces', 'circle'] as const) : (['provinces'] as const)}
        value={[mode]}
        onChange={(n) => setMode(last(n) ?? mode)}
        getLabel={(m) => tr(`alerts.areaMode.${m}`)}
      />
      {mode === 'circle' ? (
        <ChipGroup label={tr('alerts.radiusLabel')} options={RADII} value={[radius]} onChange={(n) => setRadius(last(n) ?? radius)} getLabel={(r) => tr('alerts.km', { km: r })} />
      ) : provinces.isPending ? (
        <LoadingState />
      ) : (
        <>
          <Text variant="caption" tone="secondary">
            {codes.length > 0 ? codes.map((c) => names.get(c) ?? c).join(', ') : tr('alerts.pickProvinces')}
          </Text>
          <ChipGroup label={tr('alerts.provincesLabel')} options={(provinces.data ?? []).map((x) => x.code)} value={codes} onChange={setCodes} getLabel={(c) => names.get(c) ?? c} />
        </>
      )}
      <ChipGroup label={tr('alerts.durationLabel')} options={DURATIONS} value={[hours]} onChange={(n) => setHours(last(n) ?? hours)} getLabel={(h) => tr(`alerts.duration.h${h}`)} />
      {p.id ? <Text variant="caption" tone="secondary">{tr('alerts.durationFromNow')}</Text> : null}
      {save.isError ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      {notice}
      <Button
        label={tr(p.id ? 'common.save' : 'alerts.publish')}
        disabled={!ok}
        loading={save.isPending}
        onPress={() =>
          save.mutate(
            {
              id: p.id ?? null,
              title: title.trim(),
              body: body.trim(),
              severity,
              provinceCodes: mode === 'provinces' ? codes : null,
              lng: mode === 'circle' ? lng : null,
              lat: mode === 'circle' ? lat : null,
              radiusKm: mode === 'circle' ? Number(radius) : null,
              hours: Number(hours),
            },
            {
              onSuccess: () => {
                if (!p.id) return router.back();
                setSavedSignature(signature);
                markSaved();
              },
            },
          )
        }
      />
    </Screen>
  );
}
