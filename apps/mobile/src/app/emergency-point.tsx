import { EMERGENCY_KINDS, type EmergencyKind } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ChipGroup, InlineMessage, Screen, Text, TextField } from '../components/ui';
import { useIsModerator, useSaveEmergencyPoint } from '../features/emergencyPoints/api';
import { errorKey } from '../lib/errors';

const PHONE = /^[0-9+ ()-]{3,30}$/;

/** Moderators / admins: add an emergency point at the map centre, or edit one. */
export default function EmergencyPointScreen() {
  const { t: tr } = useTranslation();
  const p = useLocalSearchParams<{ id?: string; kind?: string; name?: string; phone?: string; lng?: string; lat?: string }>();
  const isMod = useIsModerator();
  const save = useSaveEmergencyPoint();
  const [kind, setKind] = useState<EmergencyKind>((EMERGENCY_KINDS as readonly string[]).includes(p.kind ?? '') ? (p.kind as EmergencyKind) : 'hospital');
  const [name, setName] = useState(p.name ?? '');
  const [phone, setPhone] = useState(p.phone ?? '');
  const lng = Number(p.lng);
  const lat = Number(p.lat);
  const validPos = Number.isFinite(lng) && Number.isFinite(lat);
  const nameOk = name.trim().length > 0;
  const phoneOk = phone.trim() === '' || PHONE.test(phone.trim());

  if (!isMod) return <Screen><InlineMessage tone="danger" text={tr('emergencyLayer.modsOnly')} /></Screen>;
  return (
    <Screen>
      <ChipGroup
        label={tr('emergencyLayer.kind')}
        options={EMERGENCY_KINDS}
        value={[kind]}
        onChange={(next) => {
          const last = next[next.length - 1];
          if (last) setKind(last);
        }}
        getLabel={(k) => tr(`emergencyLayer.kinds.${k}`)}
      />
      <TextField label={tr('emergencyLayer.name')} value={name} onChangeText={setName} maxLength={120} />
      <TextField
        label={tr('emergencyLayer.phone')}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        maxLength={30}
        error={phoneOk ? undefined : 'emergencyLayer.phoneInvalid'}
      />
      <Text variant="caption" tone="secondary">
        {tr(p.id ? 'emergencyLayer.positionKept' : 'emergencyLayer.positionCenter')}
      </Text>
      {save.isError ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      <Button
        label={tr('common.save')}
        disabled={!nameOk || !phoneOk || !validPos}
        loading={save.isPending}
        onPress={() =>
          save.mutate({ id: p.id ?? null, kind, name: name.trim(), phone: phone.trim(), lng, lat }, { onSuccess: () => router.back() })
        }
      />
    </Screen>
  );
}
