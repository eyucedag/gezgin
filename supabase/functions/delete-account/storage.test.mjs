// node --experimental-strip-types supabase/functions/delete-account/storage.test.mjs
import assert from 'node:assert/strict';
import { listAll, removeAll } from './storage.ts';

const tree = { u: [{ name: 'a.jpg', id: '1' }, { name: 'sub', id: null }], 'u/sub': [{ name: 'b.jpg', id: '2' }] };
const calls = [];
const fake = async (url, init) => {
  calls.push([init.method, url, JSON.parse(init.body)]);
  if (init.method === 'POST') return new Response(JSON.stringify(tree[JSON.parse(init.body).prefix] ?? []));
  return new Response('[]');
};
const paths = await listAll('https://x', {}, 'avatars', 'u', fake);
assert.deepEqual(paths.sort(), ['u/a.jpg', 'u/sub/b.jpg']);
await removeAll('https://x', {}, 'avatars', paths, fake);
const del = calls.filter((c) => c[0] === 'DELETE');
assert.equal(del.length, 1);
assert.deepEqual(del[0][2].prefixes.sort(), ['u/a.jpg', 'u/sub/b.jpg']);
await assert.rejects(listAll('https://x', {}, 'b', 'u', async () => new Response('', { status: 500 })));
console.log('ok storage');
