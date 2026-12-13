// Run: node --experimental-strip-types supabase/functions/weather-alerts/evaluate.test.mjs
import assert from 'node:assert/strict';
import { evaluate } from './evaluate.ts';
const p = (hourUtc, o = {}) => ({ time: `2026-12-20T${String(hourUtc).padStart(2, '0')}:00:00Z`, temp: 15, wind: 3, symbol1h: 'clearsky_day', precip1h: 0, symbol6h: null, precip6h: null, ...o });
const day = '2026-12-20';
assert.equal(evaluate([p(6), p(9), p(12)], day), null, 'calm day');
assert.equal(evaluate([p(6), p(9, { wind: 14 })], day), 'wind');
assert.equal(evaluate([p(6), p(9, { wind: 13.9 })], day), null);
assert.equal(evaluate([p(6, { precip1h: 6 }), p(9, { precip1h: 4 })], day), 'rain', 'sums to 10 mm');
assert.equal(evaluate([p(6, { precip1h: 6 }), p(9, { precip1h: 3.9 })], day), null);
assert.equal(evaluate([p(6, { precip1h: null, precip6h: 12 })], day), 'rain', 'six-hour steps');
assert.equal(evaluate([p(9, { temp: 35 })], day), 'heat');
assert.equal(evaluate([p(9, { temp: -5 })], day), 'cold');
assert.equal(evaluate([p(9, { temp: -4.9 })], day), null);
assert.equal(evaluate([p(9, { symbol1h: 'rainandthunder', wind: 20 })], day), 'storm', 'storm wins');
assert.equal(evaluate([p(0, { wind: 30 }), p(21, { wind: 30 })], day), null, 'night hours (outside 06-22 local) are ignored');
assert.equal(evaluate([], day), null);
console.log('weather-alerts evaluate: ok');
