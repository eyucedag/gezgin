import { subcategoryBySlug } from '@gezgin/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Inbox } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE } from '../../components/ui';
import { categoryColor } from '../../features/map/markers';
import { CatalogIcon } from '../../features/places/CatalogIcon';
import { StatusBadge } from '../../features/submissions/StatusBadge';
import { useSubmissionQueue, useUsernames, type SubmissionStatus } from '../../features/submissions/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

const PENDING: readonly SubmissionStatus[] = ['pending_review', 'in_review'];
const CHANGES: readonly SubmissionStatus[] = ['changes_requested'];

export default function SubmissionQueue() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const { status } = useLocalSearchParams<{ status?: string }>();
  const statuses = status === 'changes' ? CHANGES : PENDING;
  const list = useSubmissionQueue(statuses);
  const names = useUsernames((list.data ?? []).map((s) => s.submitter_id).filter((x): x is string => !!x));
  const fmt = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  const title = status === 'changes' ? tr('admin.changes') : tr('admin.pending');
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;

  return (
    <>
      <Stack.Screen options={{ title }} />
      {list.data.length === 0 ? (
        <EmptyState icon={Inbox} title={title} body={tr('admin.queueEmpty')} />
      ) : (
        <FlatList
          refreshControl={refreshControl}
          style={{ backgroundColor: t.colors.background }}
          contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
          data={list.data}
          keyExtractor={(s) => s.id}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/admin/submission/[id]', params: { id: item.id } })}
              style={({ pressed }) => ({
                padding: t.spacing.md,
                borderRadius: t.radius.card,
                backgroundColor: t.colors.surface,
                borderWidth: 1,
                borderColor: t.colors.border,
                gap: t.spacing.xs,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: categoryColor(subcategoryBySlug(item.subcategory)?.category ?? '') }}>
                  <CatalogIcon subcategory={item.subcategory} size={18} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{item.name}</Text>
                  <Text variant="caption" tone="secondary">
                    {tr(`subcategories.${item.subcategory}`)} ·{' '}
                    {tr('admin.submittedBy', {
                      user: item.submitter_id ? (names.data?.[item.submitter_id] ?? '…') : tr('admin.unknownUser'),
                      date: fmt.format(new Date(item.created_at)),
                    })}
                  </Text>
                </View>
              </View>
              <StatusBadge status={item.status} />
            </Pressable>
          )}
        />
      )}
    </>
  );
}
