import { localeTag } from '../../lib/i18n';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CloudDownload } from 'lucide-react-native';
import { Alert } from 'react-native';
import { Button, CollapsibleSection, InlineMessage, Text } from '../../components/ui';
import { readMeta, stopsSignature, useOfflineDownloads, type OfflineMeta } from './packages';
import type { LngLat } from './tiles';

/** The route's offline package (re-read when a download finishes or is removed). */
export function useOfflineMeta(routeId: string | null | undefined): OfflineMeta | null {
  const version = useOfflineDownloads((s) => s.version);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` invalidates the cached file read
  return useMemo(() => (routeId ? readMeta(routeId) : null), [routeId, version]);
}

/** Download / update / delete the offline map for a route, with progress. */
export function OfflineSection({ routeId, stops }: { routeId: string; stops: LngLat[] }) {
  const { t: tr, i18n } = useTranslation();
  const meta = useOfflineMeta(routeId);
  const progress = useOfflineDownloads((s) => s.progress[routeId]);
  const error = useOfflineDownloads((s) => s.errors[routeId]);
  const { start, cancel, remove } = useOfflineDownloads.getState();
  const locale = localeTag(i18n.language);
  const mb = (b: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(b / 1048576);
  const outdated = meta && meta.signature !== stopsSignature(stops);
  const confirmDelete = () =>
    Alert.alert(tr('offline.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('offline.delete'), style: 'destructive', onPress: () => remove(routeId) },
    ]);
  if (stops.length === 0) return null;
  return (
    <CollapsibleSection
      icon={CloudDownload}
      title={tr('offline.title')}
      tint={4}
      defaultOpen={false}
      summary={progress ? tr('offline.downloadingShort') : meta ? tr(outdated ? 'offline.outdatedShort' : 'offline.savedShort') : null}
    >
      {progress ? (
        <>
          <Text tone="secondary">{progress.total > 0 ? tr('offline.progress', { done: progress.done, total: progress.total }) : tr('offline.preparing')}</Text>
          <Button label={tr('common.cancel')} variant="ghost" onPress={() => cancel(routeId)} />
        </>
      ) : meta ? (
        <>
          <Text tone="secondary">
            {tr('offline.ready', { mb: mb(meta.bytes), date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(meta.createdAt)) })}
          </Text>
          {meta.maxZoom < 14 ? <Text variant="caption" tone="secondary">{tr('offline.lessDetail')}</Text> : null}
          {outdated ? <InlineMessage tone="danger" text={tr('offline.outdated')} /> : null}
          {outdated ? <Button label={tr('offline.update')} onPress={() => start(routeId, stops)} /> : null}
          <Button label={tr('offline.delete')} variant="ghost" onPress={confirmDelete} />
        </>
      ) : (
        <>
          <Text variant="caption" tone="secondary">
            {tr('offline.explain')}
          </Text>
          <Button label={tr('offline.download')} variant="secondary" onPress={() => start(routeId, stops)} />
        </>
      )}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
    </CollapsibleSection>
  );
}
