import { Check, ChevronDown, ChevronRight, ListChecks, Pencil, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Button, CollapsibleSection, InlineMessage, Text, TextField, cardShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useChecklistActions, useChecklists, type Checklist as ChecklistData, type ChecklistItem } from './checklist';

type Actions = ReturnType<typeof useChecklistActions>;

/** A route's to-do / packing lists: several named lists, each can be opened or closed; items can be edited. */
export function Checklist({ routeId }: { routeId: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const lists = useChecklists(routeId);
  const actions = useChecklistActions(routeId);
  const [title, setTitle] = useState('');
  // Closed lists (by id); lists start open.
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const data = lists.data ?? [];
  const submit = () => {
    const v = title.trim();
    if (!v) return;
    actions.addList.mutate(v, { onSuccess: () => setTitle('') });
  };
  const error = lists.error ?? actions.addList.error ?? actions.renameList.error ?? actions.removeList.error ?? actions.add.error ?? actions.edit.error ?? actions.toggle.error ?? actions.remove.error;
  return (
    <CollapsibleSection icon={ListChecks} title={tr('routes.checklist.lists')} tint={3} defaultOpen={false} summary={data.length > 0 ? tr('routes.checklist.count', { count: data.length }) : null}>
      {lists.isSuccess && data.length === 0 ? <Text tone="secondary">{tr('routes.checklist.noLists')}</Text> : null}
      {data.map((l) => (
        <ListCard
          key={l.id}
          list={l}
          open={!closed.has(l.id)}
          onToggleOpen={() =>
            setClosed((s) => {
              const n = new Set(s);
              if (n.has(l.id)) n.delete(l.id);
              else n.add(l.id);
              return n;
            })
          }
          actions={actions}
        />
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField
            label={tr('routes.checklist.newList')}
            placeholder={tr('routes.checklist.newListPlaceholder')}
            value={title}
            onChangeText={setTitle}
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={submit}
            submitBehavior="submit"
          />
        </View>
        {/* Wrapped: a non-full-width Button aligns itself to the top, which broke the row's bottom alignment. */}
        <View>
          <Button label={tr('routes.checklist.add')} fullWidth={false} disabled={!title.trim()} loading={actions.addList.isPending} onPress={submit} />
        </View>
      </View>
      {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
    </CollapsibleSection>
  );
}

function ListCard({ list, open, onToggleOpen, actions }: { list: ChecklistData; open: boolean; onToggleOpen: () => void; actions: Actions }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [text, setText] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const done = list.items.filter((i) => i.done).length;
  const label = list.items.length > 0 ? tr('routes.checklist.listCount', { title: list.title, done, total: list.items.length }) : list.title;
  const Chevron = open ? ChevronDown : ChevronRight;
  const submit = () => {
    const v = text.trim();
    if (!v) return;
    actions.add.mutate({ listId: list.id, text: v }, { onSuccess: () => setText('') });
  };
  const saveTitle = () => {
    const v = renaming?.trim();
    if (v && v !== list.title) actions.renameList.mutate({ id: list.id, title: v });
    setRenaming(null);
  };
  const confirmDelete = () =>
    Alert.alert(tr('routes.checklist.deleteListTitle'), tr('routes.checklist.deleteListBody', { title: list.title }), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('routes.checklist.deleteList'), style: 'destructive', onPress: () => actions.removeList.mutate(list.id) },
    ]);
  return (
    <View style={{ gap: t.spacing.xxs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
      {renaming !== null ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <TextField label={tr('routes.checklist.listName')} value={renaming} onChangeText={setRenaming} maxLength={60} autoFocus returnKeyType="done" onSubmitEditing={saveTitle} submitBehavior="submit" />
          </View>
          <View>
            <Button label={tr('common.save')} fullWidth={false} disabled={!renaming.trim()} onPress={saveTitle} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={label}
            onPress={onToggleOpen}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs, minHeight: 40 }}
          >
            <Chevron size={20} color={t.colors.textSecondary} />
            <Text variant="bodyStrong" style={{ flex: 1 }}>
              {label}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.checklist.renameList')} onPress={() => setRenaming(list.title)} hitSlop={8} style={{ padding: t.spacing.xs }}>
            <Pencil size={18} color={t.colors.textSecondary} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.checklist.deleteList')} onPress={confirmDelete} hitSlop={8} style={{ padding: t.spacing.xs }}>
            <Trash2 size={18} color={t.colors.danger} />
          </Pressable>
        </View>
      )}
      {open ? (
        <>
          {list.items.map((i) => (
            <ItemRow key={i.id} item={i} actions={actions} />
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
            <View>
              <Button label={tr('routes.checklist.add')} fullWidth={false} disabled={!text.trim()} loading={actions.add.isPending} onPress={submit} />
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

function ItemRow({ item, actions }: { item: ChecklistItem; actions: Actions }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [editing, setEditing] = useState<string | null>(null);
  const saveText = () => {
    const v = editing?.trim();
    if (v && v !== item.text) actions.edit.mutate({ id: item.id, text: v });
    setEditing(null);
  };
  if (editing !== null) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField label={tr('routes.checklist.editLabel')} value={editing} onChangeText={setEditing} maxLength={200} autoFocus returnKeyType="done" onSubmitEditing={saveText} submitBehavior="submit" />
        </View>
        <View>
          <Button label={tr('common.save')} fullWidth={false} disabled={!editing.trim()} onPress={saveText} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs, minHeight: 40 }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.done }}
        accessibilityLabel={item.text}
        onPress={() => actions.toggle.mutate({ id: item.id, done: !item.done })}
        hitSlop={6}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: item.done ? t.colors.primary : t.colors.border,
            backgroundColor: item.done ? t.colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {item.done ? <Check size={16} color={t.colors.textOnPrimary} /> : null}
        </View>
        <Text tone={item.done ? 'secondary' : 'primary'} style={{ flex: 1, textDecorationLine: item.done ? 'line-through' : 'none' }}>
          {item.text}
        </Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.checklist.edit', { item: item.text })} onPress={() => setEditing(item.text)} hitSlop={8} style={{ padding: t.spacing.xs }}>
        <Pencil size={16} color={t.colors.textSecondary} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.checklist.remove', { item: item.text })} onPress={() => actions.remove.mutate(item.id)} hitSlop={8} style={{ padding: t.spacing.xs }}>
        <X size={18} color={t.colors.textSecondary} />
      </Pressable>
    </View>
  );
}
