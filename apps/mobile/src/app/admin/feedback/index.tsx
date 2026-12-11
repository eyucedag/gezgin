import { localeTag } from '../../../lib/i18n';
import { router } from 'expo-router';
import { MessageSquareWarning } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Chip, EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE, cardShadow } from '../../../components/ui';
import { useFeedbackList, type FeedbackStatus } from '../../../features/feedback/api';
import { errorKey } from '../../../lib/errors';
import { useTheme } from '../../../theme';

const FILTERS: (FeedbackStatus | 'all')[] = ['open', 'resolved', 'dismissed', 'all'];

export default function FeedbackList() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const [filter, setFilter] = useState<FeedbackStatus | 'all'>('open');
  const list = useFeedbackList(filter);
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });
  const label = (f: FeedbackStatus | 'all') => (f === 'all' ? tr('admin.feedbackAll') : tr(`admin.feedbackDetail.status.${f}`));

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
        <EmptyState icon={MessageSquareWarning} title={label(filter)} body={tr('admin.queueEmpty')} />
      ) : (
        <FlatList
          refreshControl={refreshControl}
          contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
          data={list.data}
          keyExtractor={(f) => f.id}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/admin/feedback/[id]', params: { id: item.id } })}
              style={{ padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, gap: t.spacing.xxs, ...cardShadow(t.scheme) }}
            >
              <Text variant="label" tone="secondary">
                {tr(`feedback.kinds.${item.kind}`)} · {tr(`admin.feedbackDetail.status.${item.status}`)} · {fmt.format(new Date(item.created_at))}
              </Text>
              <Text numberOfLines={3}>{item.description}</Text>
              {item.screenshot_path ? (
                <Text variant="caption" tone="secondary">
                  📎 {tr('feedback.screenshot')}
                </Text>
              ) : null}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
