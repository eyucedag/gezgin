import assert from 'node:assert/strict';
import { haversine, readPoint, round, slimRoute } from './parse.ts';

assert.deepEqual(readPoint({ lat: 36.2, lng: 29.6 }), { lat: 36.2, lng: 29.6 });
assert.equal(readPoint({ lat: 95, lng: 1 }), null);
assert.equal(readPoint({ lat: '1', lng: 1 }), null);
assert.deepEqual(round({ lat: 36.20184, lng: 29.63779 }), { lat: 36.202, lng: 29.638 });
const ankaraIstanbul = haversine({ lat: 39.92, lng: 32.85 }, { lat: 41.01, lng: 28.98 });
assert.ok(ankaraIstanbul > 340_000 && ankaraIstanbul < 360_000, String(ankaraIstanbul));
assert.deepEqual(slimRoute({ features: [{ properties: { summary: { distance: 451234.6, duration: 16020.2 } } }] }), { distanceM: 451235, durationS: 16020 });
assert.equal(slimRoute({ features: [] }), null);
assert.equal(slimRoute(null), null);
console.log('road-distance parse: ok');
