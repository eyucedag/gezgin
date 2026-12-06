// Run: node --experimental-strip-types supabase/functions/weather/slim.test.mjs <met-sample.json>
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { slim, visibilityByHour, withVisibility } from './slim.ts';
const sample = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = slim(sample);
assert.ok(out.updatedAt);
assert.ok(out.series.length > 24, 'has hourly series');
const first = out.series[0];
for (const k of ['time', 'temp', 'wind', 'windDir', 'humidity', 'pressure', 'cloud', 'symbol1h', 'precip1h', 'symbol6h', 'precip6h']) assert.ok(k in first, k);
assert.equal(typeof first.temp, 'number');
assert.deepEqual(slim({ properties: { timeseries: [{ time: 'x', data: { instant: { details: { air_temperature: 'hot' } }, next_1_hours: { summary: { symbol_code: '<b>' } } } }] } }).series[0].temp, null);
assert.equal(slim({ properties: { timeseries: [{ time: 'x', data: { instant: { details: {} }, next_1_hours: { summary: { symbol_code: '<b>' } } } }] } }).series[0].symbol1h, null);
const vis = visibilityByHour({ hourly: { time: ['2026-12-06T13:00', '2026-12-06T14:00'], visibility: [24140, 'x'] } });
assert.equal(vis.size, 1);
const merged = withVisibility([{ time: '2026-12-06T13:00:00Z' }, { time: '2026-12-06T14:00:00Z' }], vis);
assert.deepEqual(merged.map((e) => e.visibility), [24140, null]);
assert.equal(visibilityByHour(null).size, 0);
console.log('slim ok:', out.series.length, 'entries; last', out.series.at(-1).time);
