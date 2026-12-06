import { Check, ListChecks, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, InlineMessage, SectionTitle, Text, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useChecklist, useChecklistActions } from './checklist';

/** A route's to-do / packing list: add items, tick them off, remove them. */
export function Checklist({ routeId }: { routeId: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const list = useChecklist(routeId);
  const { add, toggle, remove } = useChecklistActions(routeId);
  const [text, setText] = useState('');
  const items = list.data ?? [];
  const doneCount = items.filter((i) => i.done).length;
  const submit = () => {
    const v = text.trim();
    if (!v) return;
    add.mutate(v, { onSuccess: () => setText('') });
  };
  const error = list.error ?? add.error ?? toggle.error ?? remove.error;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <SectionTitle icon={ListChecks} title={items.length > 0 ? tr('routes.checklist.titleCount', { done: doneCount, total: items.length }) : tr('routes.checklist.title')} tint={3} />
      {list.isSuccess && items.length === 0 ? <Text tone="secondary">{tr('routes.checklist.empty')}</Text> : null}
      {items.map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 44 }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: i.done }}
            accessibilityLabel={i.text}
            onPress={() => toggle.mutate({ id: i.id, done: !i.done })}
            hitSlop={6}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: i.done ? t.colors.primary : t.colors.border,
                backgroundColor: i.done ? t.colors.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {i.done ? <Check size={16} color={t.colors.textOnPrimary} /> : null}
            </View>
            <Text tone={i.done ? 'secondary' : 'primary'} style={{ flex: 1, textDecorationLine: i.done ? 'line-through' : 'none' }}>
              {i.text}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.checklist.remove', { item: i.text })} onPress={() => remove.mutate(i.id)} hitSlop={8} style={{ padding: t.spacing.xs }}>
            <X size={18} color={t.colors.textSecondary} />
          </Pressable>
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField
            label={tr('routes.checklist.newLabel')}
            placeholder={tr('routes.checklist.placeholder')}
            value={text}
            onChangeText={setText}
            maxLength={200}
            returnKeyType="done"
            onSubmitEditing={submit}
            submitBehavior="submit"
          />
        </View>
        <Button label={tr('routes.checklist.add')} fullWidth={false} disabled={!text.trim()} loading={add.isPending} onPress={submit} />
      </View>
      {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
    </View>
  );
}
