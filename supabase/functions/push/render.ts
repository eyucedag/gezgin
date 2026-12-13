// Pure helpers of the `push` Edge Function (no Deno APIs), tested with render.test.mjs.
import { TEMPLATES } from './templates.ts';

export type Locale = keyof typeof TEMPLATES;

/** A stored device language; anything unknown falls back to Turkish. */
export const localeOf = (v: unknown): Locale => (v === 'en' ? 'en' : 'tr');

export type Category = 'messages' | 'follows' | 'comments' | 'places' | 'location' | 'admin' | 'account';

/** Which preference switch controls a notification kind. */
export function categoryOf(kind: string): Category {
  if (kind === 'message' || kind === 'message_request') return 'messages';
  if (kind === 'new_follower' || kind === 'follow_request' || kind === 'follow_accepted') return 'follows';
  if (kind === 'new_comment' || kind === 'comment_reply' || kind === 'mentioned') return 'comments';
  if (kind === 'location_shared') return 'location';
  if (kind.startsWith('account_') || kind.startsWith('verification_')) return 'account';
  if (kind.startsWith('admin_')) return 'admin';
  return 'places';
}

/** Off only when the user switched the category off (missing key = on). */
export function wanted(prefs: unknown, kind: string): boolean {
  // Warnings, restrictions and suspensions about one's own account always arrive.
  if (categoryOf(kind) === 'account') return true;
  const p = prefs && typeof prefs === 'object' ? (prefs as Record<string, unknown>) : {};
  return p[categoryOf(kind)] !== false;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** "{{name}}" style interpolation; unknown or missing values become empty text. */
export function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => values[k] ?? '');
}

/** Title and body of a notification-table row, same wording as the in-app list. */
export function renderNotification(kind: string, data: Record<string, unknown>, locale: Locale = 'tr'): { title: string; body: string } | null {
  const T = TEMPLATES[locale];
  const template = (T.types as Record<string, string>)[kind];
  if (!template) return null;
  const feedbackKind = str(data.kind);
  const values = {
    name: str(data.name),
    feedback: str(data.feedback) || str(data.note),
    username: str(data.username),
    closed: typeof data.closed === 'number' ? String(data.closed) : '',
    days: typeof data.days === 'number' ? String(data.days) : '',
    weather: str(data.weather) ? ((T.weatherKinds as Record<string, string>)[str(data.weather)] ?? '') : '',
    kind: feedbackKind ? ((T.feedbackKinds as Record<string, string>)[feedbackKind] ?? '') : '',
  };
  return { title: T.push.title, body: interpolate(template, values) };
}

/** A chat message: sender as title; the text (or 📷 / 📍 / 🗺️) unless the recipient hides previews. */
export function renderMessage(
  sender: string,
  message: { kind: string; body: string; deleted_at: string | null },
  showPreview: boolean,
  locale: Locale = 'tr',
): { title: string; body: string } {
  const P = TEMPLATES[locale].push;
  if (!showPreview) return { title: sender, body: P.messageHidden };
  if (message.deleted_at) return { title: sender, body: P.deleted };
  if (message.kind === 'photo') return { title: sender, body: message.body ? `${P.messagePhoto} ${truncate(message.body)}` : P.messagePhoto };
  if (message.kind === 'location') return { title: sender, body: P.messageLocation };
  if (message.kind === 'route') return { title: sender, body: P.messageRoute };
  return { title: sender, body: truncate(message.body) };
}

export function truncate(s: string, max = 140): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}

/** Where tapping the notification goes (an app route). */
export function pathOf(kind: string, data: Record<string, unknown>): string {
  if (kind === 'message') return `/chat/${str(data.conversation_id)}`;
  if (kind === 'message_request') return '/message-requests';
  if (kind === 'route_invite') return '/routes';
  if (kind === 'route_journey_started') return `/journey-start?routeId=${str(data.route_id)}`;
  if (kind === 'equipment_maintenance_due') return `/equipment/${str(data.equipment_id)}`;
  if (kind === 'route_owner_transferred' || kind === 'route_weather_alert' || kind === 'route_starts_soon' || kind === 'route_journey_ended') return `/route/${str(data.route_id)}`;
  if (kind === 'route_invite_accepted') return `/route/${str(data.route_id)}`;
  if (kind === 'verification_approved' || kind === 'verification_rejected') return '/verification';
  if (kind === 'account_data_request_answered') return '/data-requests';
  return '/notifications';
}
