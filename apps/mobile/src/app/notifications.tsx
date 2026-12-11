import { router, useFocusEffect } from 'expo-router';
import { AtSign, BadgeCheck, Bell, Camera, MapPin, MapPinned, MessageCircle, MessageSquare, ShieldAlert, ShieldCheck, UserPlus, Users, type LucideIcon } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Button, EmptyState, ErrorState, InlineMessage, LoadingState, Text, cardShadow, useRefreshControl, READABLE } from '../components/ui';
import { notificationParams, useMarkAllRead, useNotifications, type NotificationRow } from '../features/notifications/api';
import { PLACE_FOCUS_ZOOM, useMapFocus, usePendingPhoto } from '../features/map/focusStore';
import { placeDetailSchema, placeKeys } from '../features/places/api';
import { errorKey } from '../lib/errors';
import { requireSupabase } from '../lib/supabase';
import { useTheme } from '../theme';

function target(n: NotificationRow): Parameters<typeof router.push>[0] | null {
  const p = notificationParams(n);
  switch (n.type) {
    case 'admin_new_submission':
      return p.submissionId ? { pathname: '/admin/submission/[id]', params: { id: p.submissionId } } : '/admin/submissions';
    case 'admin_new_photo':
      return p.photoId ? { pathname: '/admin/photo/[id]', params: { id: p.photoId } } : '/admin/photos';
    case 'photo_approved': // opened on the map by `openPlace`, photo shown full-screen
    case 'photo_rejected':
      return null;
    case 'admin_new_place_report':
      return p.reportId ? { pathname: '/admin/place-reports/[id]', params: { id: p.reportId } } : '/admin/place-reports';
    case 'new_follower':
    case 'follow_accepted':
      return p.username ? { pathname: '/u/[username]', params: { username: p.username } } : null;
    case 'mentioned':
    case 'comment_reply':
    case 'new_comment':
      return p.postId ? { pathname: '/post/[id]', params: { id: p.postId } } : null;
    case 'admin_new_video':
      return '/admin/videos';
    case 'video_approved':
    case 'video_rejected':
      return p.postId ? { pathname: '/post/[id]', params: { id: p.postId } } : null;
    case 'location_shared':
      return '/location-sharing';
    case 'follow_request':
      return '/follow-requests';
    case 'message_request':
      return '/message-requests';
    case 'route_invite':
      return '/routes';
    case 'route_journey_started':
      return p.routeId ? { pathname: '/journey-start', params: { routeId: p.routeId } } : '/routes';
    case 'equipment_maintenance_due':
      return p.equipmentId ? { pathname: '/equipment/[id]', params: { id: p.equipmentId } } : '/equipment';
    case 'route_journey_ended':
    case 'route_owner_transferred':
    case 'route_starts_soon':
    case 'route_invite_accepted':
      return p.routeId ? { pathname: '/route/[id]', params: { id: p.routeId } } : '/routes';
    case 'admin_new_content_report':
      return '/admin/content-reports';
    case 'verification_approved':
    case 'verification_rejected':
      return '/verification';
    case 'account_data_request_answered':
      return '/data-requests';
    case 'admin_new_verification':
      return null;
    case 'admin_place_maybe_closed':
      // Opened on the map by `openPlace` (needs the place's position first).
      return null;
    case 'admin_new_feedback':
      return p.feedbackId ? { pathname: '/admin/feedback/[id]', params: { id: p.feedbackId } } : '/admin/feedback';
    default:
      return '/submissions';
  }
}

export default function Notifications() {
  const t = useTheme();
  const qc = useQueryClient();
  const focus = useMapFocus((s) => s.focus);
  /** "Kapanmış olabilir": show the place on the map (its card opens there). */
  const setPendingPhoto = usePendingPhoto((s) => s.setPhotoId);
  const openPlace = async (id: string, photoId?: string) => {
    const place = await qc.fetchQuery({
      queryKey: placeKeys.detail(id),
      queryFn: async () => {
        const { data, error } = await requireSupabase().rpc('place_detail', { place_id: id });
        if (error) throw error;
        return data === null ? null : placeDetailSchema.parse(data);
      },
    }).catch(() => null);
    if (!place) return;
    setPendingPhoto(photoId || null);
    focus({ center: [place.lng, place.lat], zoom: PLACE_FOCUS_ZOOM, placeId: place.id });
    router.navigate('/');
  };
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const list = useNotifications();
  const markAll = useMarkAllRead();
  const fmt = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  // Opening the screen marks everything read (after it was shown once as unread).
  useFocusEffect(
    useCallback(() => {
      return () => markAll.mutate();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  if (list.data.length === 0) return <EmptyState icon={Bell} title={tr('notifications.title')} body={tr('notifications.empty')} />;

  return (
    <FlatList
      refreshControl={refreshControl}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
      data={list.data}
      keyExtractor={(n) => n.id}
      ListHeaderComponent={
        list.data.some((n) => !n.read_at) ? (
          <View style={{ gap: t.spacing.xs }}>
            <Button label={tr('notifications.markAllRead')} variant="ghost" fullWidth={false} loading={markAll.isPending} onPress={() => markAll.mutate()} />
            {markAll.isError ? <InlineMessage tone="danger" text={tr(errorKey(markAll.error))} /> : null}
          </View>
        ) : undefined
      }
      renderItem={({ item }) => {
        const p = notificationParams(item);
        const unread = !item.read_at;
        const to = target(item);
        const placeId = item.type === 'admin_place_maybe_closed' || item.type === 'photo_approved' ? p.placeId : '';
        const photoId = item.type === 'photo_approved' ? p.photoId : '';
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => (placeId ? void openPlace(placeId, photoId) : to && router.push(to))}
            style={[
              {
                padding: t.spacing.sm,
                borderRadius: t.radius.card,
                backgroundColor: t.colors.surface,
                borderWidth: unread ? 1 : 0,
                borderColor: t.colors.accent,
                gap: t.spacing.xxs,
              },
              cardShadow(t.scheme),
            ]}
          >
            <View style={{ flexDirection: 'row', gap: t.spacing.sm, alignItems: 'center' }}>
              <KindIcon type={item.type} />
              <Text variant={unread ? 'bodyStrong' : 'body'} style={{ flex: 1 }}>
                {tr(`notifications.types.${item.type}`, { ...p, kind: p.kind ? tr(`feedback.kinds.${p.kind}`) : '' })}
              </Text>
            </View>
            <Text variant="caption" tone="secondary">
              {fmt.format(new Date(item.created_at))}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

/** Coloured icon circle by notification kind (follow, comment, message, place …). */
function KindIcon({ type }: { type: string }) {
  const t = useTheme();
  const [Icon, tint]: [LucideIcon, number] = type.startsWith('verification_')
    ? [BadgeCheck, 1]
    : type.startsWith('account_')
    ? [ShieldAlert, 2]
    : type.startsWith('admin_')
    ? [ShieldCheck, 4]
    : type === 'message_request'
      ? [MessageCircle, 4]
      : type.includes('follow')
        ? [UserPlus, 1]
        : type === 'mentioned'
          ? [AtSign, 2]
          : type.includes('comment')
            ? [MessageSquare, 2]
            : type.startsWith('route_')
                ? [Users, 1]
                : type === 'location_shared'
              ? [MapPinned, 3]
              : type.startsWith('photo') || type.startsWith('video')
                ? [Camera, 3]
                : [MapPin, 0];
  const c = t.colors.tints[tint] ?? t.colors.tints[0];
  return (
    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c?.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={18} color={c?.fg} />
    </View>
  );
}
