import type { Message } from '../api';
import { chatMode, mergeRows } from '../chatRows';
import type { Pending } from '../outbox';

const msg = (id: string, created_at: string): Message =>
  ({
    id,
    conversation_id: 'c1',
    sender_id: 'u1',
    kind: 'text',
    body: id,
    deleted_at: null,
    created_at,
    photo_path: null,
    photo_width: null,
    photo_height: null,
    lng: null,
    lat: null,
    place_id: null,
    location_label: null,
    route_id: null,
    route_snapshot: null,
  }) as Message;

describe('mergeRows', () => {
  it('puts unsent outbox items (newest first) before server messages and hides ones the server has', () => {
    const server = [msg('m2', '2026-12-11T10:01:00Z'), msg('m1', '2026-12-11T10:00:00Z')];
    const pending: Pending[] = [
      { id: 'm2', kind: 'text', body: 'm2', created_at: '2026-12-11T10:01:00Z', state: 'sending' },
      { id: 'p1', kind: 'text', body: 'a', created_at: '2026-12-11T10:02:00Z', state: 'failed' },
      { id: 'p2', kind: 'location', lng: 30, lat: 40, created_at: '2026-12-11T10:03:00Z', state: 'sending' },
    ];
    const rows = mergeRows(server, pending, 'u1', 'c1');
    expect(rows.map((r) => [r.id, r.state])).toEqual([
      ['p2', 'sending'],
      ['p1', 'failed'],
      ['m2', 'sent'],
      ['m1', 'sent'],
    ]);
    expect(rows[0]).toMatchObject({ kind: 'location', lng: 30, lat: 40, body: '', conversation_id: 'c1' });
  });
});

describe('chatMode', () => {
  const d = { is_request: false, waiting: false, can_send: true };
  it('existing chat: from the conversation details', () => {
    expect(chatMode('c1', undefined, null)).toBe('loading');
    expect(chatMode('c1', { ...d, is_request: true }, null)).toBe('request');
    expect(chatMode('c1', { ...d, waiting: true }, null)).toBe('waiting');
    expect(chatMode('c1', d, null)).toBe('input');
    expect(chatMode('c1', { ...d, can_send: false }, null)).toBe('none');
  });
  it('new chat: from the message permission', () => {
    expect(chatMode(undefined, undefined, undefined)).toBe('loading');
    expect(chatMode(undefined, undefined, 'direct')).toBe('input');
    expect(chatMode(undefined, undefined, 'request')).toBe('input');
    expect(chatMode(undefined, undefined, 'waiting')).toBe('waiting');
    expect(chatMode(undefined, undefined, 'none')).toBe('none');
    expect(chatMode(undefined, undefined, 'self')).toBe('none');
  });
});
