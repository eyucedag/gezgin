import { router } from 'expo-router';
import { Footprints } from 'lucide-react-native';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { EmptyState, ErrorState, InlineMessage, LoadingState, Text, useRefreshControl, cardShadow, READABLE } from '../components/ui';
import { formatDistance } from '../features/places/geo';
import { useMyJourneys } from '../features/journeys/api';
import { useJourneys } from '../features/journeys/store';
import { formatDuration } from '../features/journeys/track';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function Journeys() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const list = useMyJourneys();
  // Select the stable array and filter outside the selector (a new array per render loops forever).
  const pending = useJourneys((s) => s.pending);
  const local = useMemo(() => pending.filter((j) => !j.discarded), [pending]);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  const finished = list.data.filter((j) => j.status === 'finished');
  return (
    <FlatList
      refreshControl={refreshControl}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.sm, gap: t.spacing.sm }, READABLE]}
      data={finished}
      keyExtractor={(j) => j.id}
      ListHeaderComponent={
        local.length > 0 ? (
          <View style={{ gap: t.spacing.sm }}>
            <InlineMessage tone="secondary" text={tr('journeys.pendingUpload', { count: local.length })} />
            {local.map((j) => (
              <View key={j.id} style={{ padding: t.spacing.sm, gap: 2, borderRadius: t.radius.card, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, opacity: 0.8 }}>
                <Text variant="bodyStrong">{j.routeTitle ?? tr('journeys.free')}</Text>
                <Text variant="caption" tone="secondary">
                  {fmt.format(new Date(j.startedAt))} · {formatDistance(j.distanceM, locale)} · {formatDuration(j.movingS, { h: tr('journeys.h'), m: tr('journeys.m') })} · {tr('journeys.uploading')}
                </Text>
              </View>
            ))}
          </View>
        ) : undefined
      }
      ListEmptyComponent={<EmptyState icon={Footprints} title={tr('journeys.historyTitle')} body={tr('journeys.historyEmpty')} />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/journey/[id]', params: { id: item.id } })}
          style={({ pressed }) => [{ padding: t.spacing.sm, gap: 2, borderRadius: t.radius.card, backgroundColor: t.colors.surface, opacity: pressed ? 0.85 : 1 }, cardShadow(t.scheme)]}
        >
          <Text variant="bodyStrong">{item.route_title ?? tr('journeys.free')}</Text>
          <Text variant="caption" tone="secondary">
            {fmt.format(new Date(item.started_at))} · {formatDistance(item.distance_m, locale)} · {formatDuration(item.moving_s, { h: tr('journeys.h'), m: tr('journeys.m') })}
          </Text>
        </Pressable>
      )}
    />
  );
}
