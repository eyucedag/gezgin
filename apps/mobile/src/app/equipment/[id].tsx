import { localeTag } from '../../lib/i18n';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Trash2, Wrench } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Button, DateField, ErrorState, InlineMessage, LoadingState, Screen, SectionTitle, Text, TextField } from '../../components/ui';
import { fromIso, toIso, useEquipment, useEquipmentActions, type Equipment } from '../../features/equipment/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** One piece of equipment: name, notes, next maintenance date and the maintenance log ("new" creates one). */
export default function EquipmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = useEquipment();
  if (id !== 'new' && list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  const item = id === 'new' ? null : (list.data?.find((e) => e.id === id) ?? null);
  if (id !== 'new' && !item) return <ErrorState messageKey="equipment.notFound" />;
  return <EquipmentForm key={item?.id ?? 'new'} item={item} />;
}

function EquipmentForm({ item }: { item: Equipment | null }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { save, remove, addMaintenance, removeMaintenance } = useEquipmentActions();
  const [name, setName] = useState(item?.name ?? '');
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [nextOn, setNextOn] = useState(fromIso(item?.next_maintenance_on ?? null));
  const [logDate, setLogDate] = useState('');
  const [logNote, setLogNote] = useState('');
  const year = new Date().getFullYear();
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const error = save.error ?? remove.error ?? addMaintenance.error ?? removeMaintenance.error;

  const submit = () =>
    save.mutate(
      { ...(item ? { id: item.id } : {}), name, notes, nextOn: toIso(nextOn) },
      { onSuccess: (newId) => (item ? undefined : newId ? router.replace({ pathname: '/equipment/[id]', params: { id: newId } }) : router.back()) },
    );
  const confirmDelete = () =>
    item &&
    Alert.alert(tr('equipment.deleteTitle'), item.name, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('equipment.delete'), style: 'destructive', onPress: () => remove.mutate(item.id, { onSuccess: () => router.back() }) },
    ]);
  const addLog = () => {
    const iso = toIso(logDate);
    if (!item || !iso) return;
    addMaintenance.mutate(
      { equipmentId: item.id, doneOn: iso, note: logNote },
      {
        onSuccess: () => {
          setLogDate('');
          setLogNote('');
        },
      },
    );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: item ? item.name : tr('equipment.add') }} />
      <View style={{ gap: t.spacing.md }}>
        <TextField label={tr('equipment.name')} value={name} onChangeText={setName} maxLength={80} placeholder={tr('equipment.namePlaceholder')} />
        <TextField label={tr('equipment.notes')} value={notes} onChangeText={setNotes} maxLength={2000} multiline />
        <DateField label={tr('equipment.nextMaintenance')} value={nextOn} onChange={setNextOn} minYear={year - 1} maxYear={year + 10} />
        <Button label={tr('common.save')} disabled={!name.trim()} loading={save.isPending} onPress={submit} />

        {item ? (
          <View style={{ gap: t.spacing.sm }}>
            <SectionTitle icon={Wrench} title={tr('equipment.logTitle')} tint={1} />
            {item.equipment_maintenance.length === 0 ? <Text tone="secondary">{tr('equipment.logEmpty')}</Text> : null}
            {item.equipment_maintenance.map((m) => (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{fmt.format(new Date(`${m.done_on}T00:00:00Z`))}</Text>
                  {m.note ? <Text tone="secondary">{m.note}</Text> : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('equipment.logDelete')}
                  onPress={() => removeMaintenance.mutate(m.id)}
                  hitSlop={8}
                  style={{ padding: t.spacing.xs }}
                >
                  <Trash2 size={18} color={t.colors.textSecondary} />
                </Pressable>
              </View>
            ))}
            <DateField label={tr('equipment.logDate')} value={logDate} onChange={setLogDate} minYear={year - 30} maxYear={year} />
            <TextField label={tr('equipment.logNote')} value={logNote} onChangeText={setLogNote} maxLength={500} />
            <Button label={tr('equipment.logAdd')} variant="secondary" disabled={!toIso(logDate)} loading={addMaintenance.isPending} onPress={addLog} />
            <Button label={tr('equipment.delete')} variant="ghost" onPress={confirmDelete} />
          </View>
        ) : null}
        {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
      </View>
    </Screen>
  );
}
