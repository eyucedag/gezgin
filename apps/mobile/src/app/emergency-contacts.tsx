import { randomUUID } from 'expo-crypto';
import { Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, IconButton, InlineMessage, Screen, Text, TextField, cardShadow } from '../components/ui';
import { EMERGENCY_CONTACTS_MAX, emergencyContactSchema, useEmergencyContacts } from '../features/emergency/contacts';
import { useTheme } from '../theme';

type Draft = { id: string | null; name: string; phone: string; relation: string };
const EMPTY: Draft = { id: null, name: '', phone: '', relation: '' };

/** Add / edit / delete personal emergency contacts (kept only on this phone). */
export default function EmergencyContacts() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const contacts = useEmergencyContacts((s) => s.contacts);
  const save = useEmergencyContacts((s) => s.save);
  const remove = useEmergencyContacts((s) => s.remove);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<'name' | 'phone', string>>>({});
  const full = draft.id === null && contacts.length >= EMERGENCY_CONTACTS_MAX;

  const submit = () => {
    const parsed = emergencyContactSchema.safeParse({ ...draft, id: draft.id ?? randomUUID() });
    if (!parsed.success) {
      const e: Partial<Record<'name' | 'phone', string>> = {};
      for (const i of parsed.error.issues) if (i.path[0] === 'name' || i.path[0] === 'phone') e[i.path[0]] = tr(i.message);
      setErrors(e);
      return;
    }
    if (save(parsed.data)) {
      setDraft(EMPTY);
      setErrors({});
    }
  };

  const confirmRemove = (id: string, name: string) =>
    Alert.alert(tr('emergencyContacts.deleteConfirm', { name }), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('emergencyContacts.delete'), style: 'destructive', onPress: () => remove(id) },
    ]);

  return (
    <Screen>
      <Text tone="secondary">{tr('emergencyContacts.intro', { max: EMERGENCY_CONTACTS_MAX })}</Text>

      {contacts.map((c) => (
        <View
          key={c.id}
          style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}
        >
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {c.relation ? `${c.name} (${c.relation})` : c.name}
            </Text>
            <Text tone="secondary">{c.phone}</Text>
          </View>
          <IconButton icon={Pencil} label={tr('emergencyContacts.edit', { name: c.name })} onPress={() => setDraft({ ...c, id: c.id })} />
          <IconButton icon={Trash2} tone="danger" label={tr('emergencyContacts.deleteA11y', { name: c.name })} onPress={() => confirmRemove(c.id, c.name)} />
        </View>
      ))}

      <View style={{ gap: t.spacing.sm }}>
        <Text variant="heading">{draft.id ? tr('emergencyContacts.editTitle') : tr('emergencyContacts.addTitle')}</Text>
        {full ? (
          <InlineMessage tone="secondary" text={tr('emergencyContacts.full', { max: EMERGENCY_CONTACTS_MAX })} />
        ) : (
          <>
            <TextField label={tr('emergencyContacts.name')} value={draft.name} onChangeText={(name) => setDraft((d) => ({ ...d, name }))} maxLength={60} error={errors.name} />
            <TextField
              label={tr('emergencyContacts.phone')}
              value={draft.phone}
              onChangeText={(phone) => setDraft((d) => ({ ...d, phone }))}
              keyboardType="phone-pad"
              maxLength={24}
              error={errors.phone}
            />
            <TextField
              label={tr('emergencyContacts.relation')}
              placeholder={tr('emergencyContacts.relationPlaceholder')}
              value={draft.relation}
              onChangeText={(relation) => setDraft((d) => ({ ...d, relation }))}
              maxLength={40}
            />
            <Button label={tr('common.save')} onPress={submit} />
            {draft.id ? <Button label={tr('common.cancel')} variant="ghost" onPress={() => setDraft(EMPTY)} /> : null}
          </>
        )}
      </View>
    </Screen>
  );
}
