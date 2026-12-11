import { localeTag } from '../../lib/i18n';
import { BUDGET_CATEGORIES, type BudgetCategory } from '@gezgin/shared';
import { Minus, Plus, Wallet, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Chip, CollapsibleSection, InlineMessage, Text, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { parseAmount, summarize, useBudget, useBudgetActions } from './budget';

/** Route budget: items by category (₺), total, per category and per person. */
export function Budget({ routeId, people, stopNames }: { routeId: string; people: number | null; stopNames: string[] }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const budget = useBudget(routeId);
  const { save, remove, setPeople } = useBudgetActions(routeId);
  const [adding, setAdding] = useState(false);
  /** Item being edited (null: a new item). */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<BudgetCategory>('accommodation');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [stop, setStop] = useState<string | null>(null);
  const money = new Intl.NumberFormat(localeTag(i18n.language), { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 });
  const items = budget.data ?? [];
  const sum = summarize(items, people);
  const amount = parseAmount(amountText, i18n.language);
  const count = people ?? 1;
  const reset = () => {
    setTitle('');
    setAmountText('');
    setStop(null);
    setAdding(false);
    setEditingId(null);
  };
  const edit = (i: (typeof items)[number]) => {
    setEditingId(i.id);
    setCategory(i.category);
    setTitle(i.title);
    setAmountText(String(i.amount).replace('.', ','));
    setStop(i.stop_name);
    setAdding(true);
  };
  const submit = () => {
    if (amount === null || !title.trim()) return;
    save.mutate({ id: editingId, category, title: title.trim(), amount, stopName: stop }, { onSuccess: reset });
  };
  const error = budget.error ?? save.error ?? remove.error ?? setPeople.error;
  return (
    <CollapsibleSection icon={Wallet} title={tr('routes.budget.title')} tint={2} defaultOpen={false} summary={items.length > 0 ? money.format(sum.total) : null}>
      {items.length > 0 ? (
        <View style={{ gap: 2 }}>
          <Text variant="title">{money.format(sum.total)}</Text>
          {sum.perPerson !== null ? <Text tone="secondary">{tr('routes.budget.perPerson', { amount: money.format(sum.perPerson), count })}</Text> : null}
          {sum.byCategory.map((c) => (
            <Text key={c.category} variant="caption" tone="secondary">
              {tr(`routes.budget.categories.${c.category}`)}: {money.format(c.amount)} · %{Math.round((c.amount / (sum.total || 1)) * 100)}
            </Text>
          ))}
        </View>
      ) : budget.isSuccess ? (
        <Text tone="secondary">{tr('routes.budget.empty')}</Text>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
        <Text style={{ flex: 1 }}>{tr('routes.budget.people', { count })}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.budget.peopleLess')} disabled={count <= 1} onPress={() => setPeople.mutate(count - 1 <= 1 ? null : count - 1)} hitSlop={6} style={{ padding: t.spacing.xs, opacity: count <= 1 ? 0.3 : 1 }}>
          <Minus size={20} color={t.colors.textPrimary} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.budget.peopleMore')} disabled={count >= 50} onPress={() => setPeople.mutate(count + 1)} hitSlop={6} style={{ padding: t.spacing.xs }}>
          <Plus size={20} color={t.colors.textPrimary} />
        </Pressable>
      </View>

      {items.map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 44 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('routes.budget.edit', { item: i.title })}
            onPress={() => edit(i)}
            style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={{ flex: 1 }}>
              <Text>{i.title}</Text>
              <Text variant="caption" tone="secondary">
                {[tr(`routes.budget.categories.${i.category}`), i.stop_name].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Text variant="bodyStrong">{money.format(i.amount)}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.budget.remove', { item: i.title })} onPress={() => remove.mutate(i.id)} hitSlop={8} style={{ padding: t.spacing.xs }}>
            <X size={18} color={t.colors.textSecondary} />
          </Pressable>
        </View>
      ))}

      {adding ? (
        <View style={{ gap: t.spacing.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
            {BUDGET_CATEGORIES.map((c) => (
              <Chip key={c} label={tr(`routes.budget.categories.${c}`)} selected={category === c} onToggle={() => setCategory(c)} />
            ))}
          </View>
          <TextField label={tr('routes.budget.itemTitle')} placeholder={tr('routes.budget.itemPlaceholder')} value={title} onChangeText={setTitle} maxLength={120} />
          <TextField
            label={tr('routes.budget.amount')}
            placeholder="0,00"
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="decimal-pad"
            maxLength={16}
            error={amountText && amount === null ? 'routes.budget.amountInvalid' : undefined}
          />
          {stopNames.length > 0 ? (
            <View style={{ gap: t.spacing.xs }}>
              <Text variant="label" tone="secondary">
                {tr('routes.budget.stop')}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
                {stopNames.map((n) => (
                  <Chip key={n} label={n} selected={stop === n} onToggle={() => setStop(stop === n ? null : n)} />
                ))}
              </View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
            <Button label={tr(editingId ? 'routes.budget.saveItem' : 'routes.budget.add')} fullWidth={false} disabled={amount === null || !title.trim()} loading={save.isPending} onPress={submit} />
            <Button label={tr('common.cancel')} variant="ghost" fullWidth={false} onPress={reset} />
          </View>
        </View>
      ) : (
        <Button label={tr('routes.budget.addItem')} variant="secondary" onPress={() => setAdding(true)} />
      )}
      {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
    </CollapsibleSection>
  );
}
