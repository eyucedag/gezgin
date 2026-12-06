import { useContentReports } from '../../features/reports/api';
import { router, type Href } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { InlineMessage, Screen, Text, cardShadow } from '../../components/ui';
import { useFeedbackList } from '../../features/feedback/api';
import { usePlaceReports } from '../../features/places/interactions';
import { usePendingVideoPosts } from '../../features/posts/api';
import { useStorageUsage } from '../../features/admin/storage';
import { usePendingPhotos } from '../../features/photos/api';
import { useSubmissionQueue } from '../../features/submissions/api';
import { useTheme } from '../../theme';

function Row({ label, count, to }: { label: string; count: number | null; to: Href }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count === null ? label : `${label}: ${count}`}
      onPress={() => router.push(to)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        padding: t.spacing.md,
        minHeight: 56,
        borderRadius: t.radius.card,
        backgroundColor: t.colors.surface,
        opacity: pressed ? 0.85 : 1, ...cardShadow(t.scheme) })}
    >
      <Text variant="bodyStrong" style={{ flex: 1 }}>
        {label}
      </Text>
      {count !== null ? (
        <View style={{ minWidth: 28, paddingHorizontal: 8, height: 28, borderRadius: 14, backgroundColor: count > 0 ? t.colors.primary : t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.xs }}>
          <Text variant="label" style={{ color: count > 0 ? t.colors.textOnPrimary : t.colors.textSecondary }}>
            {String(count)}
          </Text>
        </View>
      ) : null}
      <ChevronRight size={20} color={t.colors.textSecondary} />
    </Pressable>
  );
}

export default function AdminHome() {
  const { t: tr } = useTranslation();
  const pending = useSubmissionQueue(['pending_review', 'in_review']);
  const changes = useSubmissionQueue(['changes_requested']);
  const feedback = useFeedbackList('open');
  const photos = usePendingPhotos();
  const reports = usePlaceReports('open');
  const contentReports = useContentReports('open');
  const videos = usePendingVideoPosts();
  const storage = useStorageUsage();
  return (
    <Screen>
      <Row label={tr('adminAddPlace.title')} count={null} to="/admin/add-place" />
      <Row label={tr('admin.pending')} count={pending.data?.length ?? null} to={{ pathname: '/admin/submissions', params: { status: 'pending' } }} />
      <Row label={tr('admin.changes')} count={changes.data?.length ?? null} to={{ pathname: '/admin/submissions', params: { status: 'changes' } }} />
      <Row label={tr('admin.photosPending')} count={photos.data?.length ?? null} to="/admin/photos" />
      <Row label={tr('admin.videos.title')} count={videos.data?.length ?? null} to="/admin/videos" />
      <Row label={tr('admin.contentReports.open')} count={contentReports.data?.length ?? null} to="/admin/content-reports" />
      <Row label={tr('admin.placeReports.open')} count={reports.data?.length ?? null} to="/admin/place-reports" />
      <Row label={tr('emergencyLayer.importTitle')} count={null} to="/admin/emergency-import" />
      <Row label={tr('admin.feedbackOpen')} count={feedback.data?.length ?? null} to="/admin/feedback" />
      {storage.data ? (
        <InlineMessage
          tone={storage.data.totalMb > 800 ? 'danger' : 'secondary'}
          text={tr('admin.storage', { used: storage.data.totalMb.toFixed(1), videos: storage.data.videoMb.toFixed(1) })}
        />
      ) : null}
      <InlineMessage tone="secondary" text={tr('admin.webNote')} />
    </Screen>
  );
}
