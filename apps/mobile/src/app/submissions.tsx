import { localeTag } from '../lib/i18n';
import { router } from 'expo-router';
import { MapPinPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { Button, EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE, cardShadow } from '../components/ui';
import { CatalogIcon } from '../features/places/CatalogIcon';
import { StatusBadge } from '../features/submissions/StatusBadge';
import { useMySubmissions } from '../features/submissions/api';
import { categoryColor } from '../features/map/markers';
import { subcategoryBySlug } from '@gezgin/shared';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function MySubmissions() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const list = useMySubmissions();
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium' });

  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  if (list.data.length === 0) return <EmptyState icon={MapPinPlus} title={tr('submissions.title')} body={tr('submissions.empty')} />;

  return (
    <FlatList
      refreshControl={refreshControl}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
      data={list.data}
      keyExtractor={(s) => s.id}
      renderItem={({ item }) => (
        <View style={{ padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, gap: t.spacing.xs, ...cardShadow(t.scheme) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: categoryColor(subcategoryBySlug(item.subcategory)?.category ?? '') }}>
              <CatalogIcon subcategory={item.subcategory} size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{item.name}</Text>
              <Text variant="caption" tone="secondary">
                {tr(`subcategories.${item.subcategory}`)} · {tr('submissions.sentAt', { date: fmt.format(new Date(item.created_at)) })}
              </Text>
            </View>
          </View>
          <StatusBadge status={item.status} />
          {item.reviewer_feedback ? <Text tone="secondary">{tr('submissions.feedback', { feedback: item.reviewer_feedback })}</Text> : null}
          {item.status === 'changes_requested' ? (
            <Button label={tr('submissions.fix')} variant="secondary" onPress={() => router.push({ pathname: '/place-new', params: { submissionId: item.id } })} />
          ) : null}
        </View>
      )}
    />
  );
}
