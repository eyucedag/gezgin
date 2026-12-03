import assert from 'node:assert/strict';
import { overpassQuery, toRows } from './parse.ts';

assert.match(overpassQuery('health_center'), /amenity"="clinic"\]\(area\.a\);nwr\["healthcare"="centre"\]/);
const rows = toRows('police', [
  { type: 'node', id: 1, lat: 41, lon: 29, tags: { name: 'Kadıköy Jandarma Karakolu', phone: '+90 216 000 00 00;112' } },
  { type: 'way', id: 2, center: { lat: 40, lon: 30 }, tags: { name: 'Merkez Karakolu', phone: 'call me' } },
  { type: 'node', id: 3, tags: {} },
]);
assert.equal(rows.length, 2);
assert.deepEqual(rows[0], { kind: 'gendarmerie', name: 'Kadıköy Jandarma Karakolu', phone: '+90 216 000 00 00', lng: 29, lat: 41, osm_ref: 'node/1' });
assert.equal(rows[1].kind, 'police');
assert.equal(rows[1].phone, null);
assert.equal(toRows('pharmacy', [{ type: 'node', id: 4, lat: 1, lon: 2 }])[0].name, 'Eczane');
assert.equal(toRows('afad', [{ type: 'node', id: 5, lat: 1, lon: 2, tags: { name: 'Bafad' } }]).length, 0);
assert.equal(toRows('afad', [{ type: 'node', id: 6, lat: 1, lon: 2, tags: { name: 'İl AFAD Müdürlüğü' } }]).length, 1);
console.log('emergency-import parse: ok');
