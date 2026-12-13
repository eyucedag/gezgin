import type { router } from 'expo-router';
import { notificationParams, type NotificationRow } from './api';

/** Where tapping a notification in the list goes; null when the text is the whole message (or the map opens it). */
export function notificationTarget(n: NotificationRow): Parameters<typeof router.push>[0] | null {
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
    case 'route_weather_alert':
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
    case 'submission_approved':
    case 'submission_rejected':
    case 'submission_changes_requested':
      return '/submissions';
    // The text says it all; restrictions also show as a banner. Answered on the web admin site.
    case 'account_warning':
    case 'account_restricted':
    case 'account_suspended':
    case 'account_reinstated':
    case 'admin_new_data_request':
      return null;
    default: {
      // A new notification type must be routed here (compile error otherwise).
      const unhandled: never = n.type;
      return unhandled;
    }
  }
}
