import { localeTag } from '../../lib/i18n';
import { router } from 'expo-router';
import { Backpack } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Button, EmptyState, ErrorState, LoadingState, READABLE, Text, cardShadow } from '../../components/ui';
import { daysUntil, useEquipment } from '../../features/equipment/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** My equipment (private): name, next maintenance, last maintenance. */
export default function EquipmentList() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const list = useEquipment();
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const date = (iso: string) => fmt.format(new Date(`${iso}T00:00:00Z`));
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm, flexGrow: 1 }, READABLE]}
      data={list.data}
      keyExtractor={(e) => e.id}
      ListHeaderComponent={
        <View style={{ gap: t.spacing.xs }}>
          <Text tone="secondary">{tr('equipment.intro')}</Text>
          <Button label={tr('equipment.add')} onPress={() => router.push({ pathname: '/equipment/[id]', params: { id: 'new' } })} />
        </View>
      }
      ListEmptyComponent={<EmptyState icon={Backpack} title={tr('equipment.emptyTitle')} body={tr('equipment.emptyBody')} />}
      renderItem={({ item }) => {
        const days = daysUntil(item.next_maintenance_on);
        const last = item.equipment_maintenance[0];
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/equipment/[id]', params: { id: item.id } })}
            style={({ pressed }) => [{ padding: t.spacing.md, gap: t.spacing.xxs, borderRadius: t.radius.card, backgroundColor: t.colors.surface, opacity: pressed ? 0.85 : 1 }, cardShadow(t.scheme)]}
          >
            <Text variant="bodyStrong">{item.name}</Text>
            {item.next_maintenance_on && days !== null ? (
              <Text variant="caption" style={{ color: days < 0 ? t.colors.danger : days <= 7 ? t.colors.warning : t.colors.textSecondary }}>
                {days < 0
                  ? tr('equipment.overdue', { date: date(item.next_maintenance_on) })
                  : days === 0
                    ? tr('equipment.dueToday')
                    : tr('equipment.nextOn', { date: date(item.next_maintenance_on), count: days })}
              </Text>
            ) : null}
            {last ? (
              <Text variant="caption" tone="secondary">
                {tr('equipment.lastOn', { date: date(last.done_on) })}
              </Text>
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}
