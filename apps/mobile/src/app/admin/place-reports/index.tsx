import { localeTag } from '../../../lib/i18n';
import { PLACE_REPORT_STATUSES, type PlaceReportStatus } from '@gezgin/shared';
import { router } from 'expo-router';
import { Flag } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Chip, EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE, cardShadow } from '../../../components/ui';
import { usePlaceReports } from '../../../features/places/interactions';
import { errorKey } from '../../../lib/errors';
import { useTheme } from '../../../theme';

const FILTERS: (PlaceReportStatus | 'all')[] = [...PLACE_REPORT_STATUSES, 'all'];

export default function PlaceReportList() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const [filter, setFilter] = useState<PlaceReportStatus | 'all'>('open');
  const list = usePlaceReports(filter);
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });
  const label = (f: PlaceReportStatus | 'all') => (f === 'all' ? tr('admin.placeReports.all') : tr(`admin.feedbackDetail.status.${f}`));

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs, padding: t.spacing.md, paddingBottom: 0 }}>
        {FILTERS.map((f) => (
          <Chip key={f} label={label(f)} selected={filter === f} onToggle={() => setFilter(f)} />
        ))}
      </View>
      {list.isPending ? (
        <LoadingState />
      ) : list.isError ? (
        <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />
      ) : list.data.length === 0 ? (
        <EmptyState icon={Flag} title={label(filter)} body={tr('admin.placeReports.empty')} />
      ) : (
        <FlatList
          refreshControl={refreshControl}
          contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
          data={list.data}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/admin/place-reports/[id]', params: { id: item.id } })}
              style={{ padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, gap: t.spacing.xxs, ...cardShadow(t.scheme) }}
            >
              <Text variant="label" tone="secondary">
                {tr(`placeReport.reasons.${item.reason}`)} · {label(item.status)} · {fmt.format(new Date(item.created_at))}
              </Text>
              <Text variant="bodyStrong">{item.place_name ?? '—'}</Text>
              {item.details ? <Text numberOfLines={3}>{item.details}</Text> : null}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
