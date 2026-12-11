import type { ConversationDetail, Message, MessagePermission } from './api';
import type { BubbleState } from './MessageBubble';
import type { Pending } from './outbox';

/** A message as listed in a chat: from the server ("sent") or still in the outbox. */
export type Row = Message & { state: BubbleState; localUri?: string };

export const NO_PENDING: Pending[] = [];

export const pendingRow = (p: Pending, me: string | null, conversationId: string): Row => ({
  id: p.id,
  conversation_id: conversationId,
  sender_id: me,
  kind: p.kind,
  body: p.kind === 'text' ? p.body : '',
  deleted_at: null,
  created_at: p.created_at,
  photo_path: null,
  photo_width: p.kind === 'photo' ? p.image.width : null,
  photo_height: p.kind === 'photo' ? p.image.height : null,
  lng: p.kind === 'location' ? p.lng : null,
  lat: p.kind === 'location' ? p.lat : null,
  place_id: null,
  location_label: null,
  route_id: null,
  route_snapshot: null,
  state: p.state,
  ...(p.kind === 'photo' ? { localUri: p.image.uri } : {}),
});

/** Server messages (newest first) with the outbox items the server does not have yet in front of them. */
export function mergeRows(server: Message[], pending: Pending[], me: string | null, conversationId: string): Row[] {
  const ids = new Set(server.map((m) => m.id));
  const local = pending
    .filter((p) => !ids.has(p.id))
    .map((p) => pendingRow(p, me, conversationId))
    .reverse();
  return [...local, ...server.map((m) => ({ ...m, state: 'sent' as const }))];
}

export type ChatMode = 'input' | 'request' | 'waiting' | 'none' | 'loading';

/** What the bottom of the chat offers: an input, the accept / decline request bar, or a note. */
export function chatMode(conversationId: string | undefined, d: Pick<ConversationDetail, 'is_request' | 'waiting' | 'can_send'> | null | undefined, perm: MessagePermission | null | undefined): ChatMode {
  if (conversationId) {
    if (!d) return 'loading';
    if (d.is_request) return 'request';
    if (d.waiting) return 'waiting';
    return d.can_send ? 'input' : 'none';
  }
  if (!perm) return 'loading';
  if (perm === 'direct' || perm === 'request') return 'input';
  return perm === 'waiting' ? 'waiting' : 'none';
}
