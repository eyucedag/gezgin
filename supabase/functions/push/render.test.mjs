// node --experimental-strip-types supabase/functions/push/render.test.mjs
import assert from 'node:assert/strict';
import { categoryOf, localeOf, pathOf, renderMessage, renderNotification, truncate, wanted } from './render.ts';

assert.equal(categoryOf('message'), 'messages');
assert.equal(categoryOf('follow_request'), 'follows');
assert.equal(categoryOf('mentioned'), 'comments');
assert.equal(categoryOf('admin_new_photo'), 'admin');
assert.equal(categoryOf('submission_approved'), 'places');
assert.equal(wanted({}, 'message'), true);
assert.equal(wanted({ messages: false }, 'message_request'), false);
assert.equal(wanted({ messages: false }, 'new_follower'), true);
assert.equal(wanted({ places: false, admin: false }, 'account_restricted'), true);

assert.deepEqual(renderNotification('new_follower', { username: 'ayse' }).body.includes('@ayse'), true);
assert.equal(renderNotification('unknown_kind', {}), null);
assert.equal(renderNotification('admin_place_maybe_closed', { name: 'Şelale', closed: 3 }).body, '"Şelale" kapanmış olabilir: son 30 günde 3 kişi kapanmış dedi.');
const fb = renderNotification('admin_new_feedback', { kind: 'bug' });
assert.ok(fb && !fb.body.includes('{{'), 'no raw placeholders');

assert.deepEqual(renderMessage('Ayşe Y.', { kind: 'text', body: 'Yarın   yola\nçıkıyorum', deleted_at: null }, true), { title: 'Ayşe Y.', body: 'Yarın yola çıkıyorum' });
assert.equal(renderMessage('Ayşe Y.', { kind: 'text', body: 'gizli içerik', deleted_at: null }, false).body.includes('gizli'), false);
assert.ok(renderMessage('Ayşe Y.', { kind: 'photo', body: '', deleted_at: null }, true).body.startsWith('📷'));
assert.ok(renderMessage('Ayşe Y.', { kind: 'location', body: '', deleted_at: null }, true).body.startsWith('📍'));
assert.ok(renderMessage('Ayşe Y.', { kind: 'route', body: '', deleted_at: null }, true).body.startsWith('🗺️'));
assert.equal(truncate('a'.repeat(200)).length, 140);
assert.equal(pathOf('message', { conversation_id: 'c1' }), '/chat/c1');
assert.equal(pathOf('new_comment', {}), '/notifications');
assert.equal(pathOf('verification_approved', {}), '/verification');
assert.equal(categoryOf('verification_rejected'), 'account');
assert.match(renderNotification('verification_rejected', { note: 'Az katkı' }).body, /Az katkı/);
// English phones get English text; unknown stored languages fall back to Turkish.
assert.equal(localeOf('en'), 'en');
assert.equal(localeOf('de'), 'tr');
assert.equal(localeOf(null), 'tr');
const enClosed = renderNotification('admin_place_maybe_closed', { name: 'Şelale', closed: 3 }, 'en');
assert.ok(enClosed && enClosed.body.includes('Şelale') && enClosed.body.includes('3') && !enClosed.body.includes('kapanmış'), enClosed?.body);
assert.equal(renderMessage('Ayşe Y.', { kind: 'text', body: 'x', deleted_at: null }, false, 'en').body, 'Sent you a message');
assert.equal(renderMessage('Ayşe Y.', { kind: 'photo', body: '', deleted_at: null }, true, 'en').body, '📷 Photo');
const enFb = renderNotification('admin_new_feedback', { kind: 'bug' }, 'en');
assert.ok(enFb && !enFb.body.includes('{{'), 'no raw placeholders in English');
console.log('push render: all ok');
