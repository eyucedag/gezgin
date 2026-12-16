// Internet popularity of OSM-imported suggestions, from open data only:
//   web_views   = Wikipedia page views (last 12 months, tr+en articles) via OSM `wikipedia`/`wikidata` tags
//   osm_signals = count of notable OSM tags
// Usage: node scripts/place-popularity.mjs <places.json> <out.json>   places.json: [{sid, u (osm url)}]
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (place popularity)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, init = {}) {
  for (let i = 0; i < 6; i++) {
    let r; try { r = await fetch(url, { headers: UA, ...init }); } catch { await sleep(3000); continue; }
    if (r.status === 429 || r.status === 503 || r.status === 504) { await sleep((Number(r.headers.get('retry-after')) || 20) * 1000); continue; }
    if (r.status === 404) return null;
    if (!r.ok) { if (r.status >= 500) { await sleep(10000); continue; } return null; }
    try { return JSON.parse(await r.text()); } catch { await sleep(10000); continue; }
  }
  return null;
}
const OVERPASS = 'https://overpass.kumi.systems/api/interpreter';
const SIGNALS = ['wikidata', 'wikipedia', 'website', 'opening_hours', 'phone', 'image', 'wikimedia_commons'];
const [placesF, outF] = process.argv.slice(2);
const places = JSON.parse(readFileSync(placesF, 'utf8'));
const refs = places.map((p) => { const m = /\/(node|way|relation)\/(\d+)/.exec(p.u ?? ''); return m ? { sid: p.sid, key: `${m[1]}/${m[2]}`, type: m[1], id: m[2] } : null; }).filter(Boolean);
const tags = new Map();
for (let i = 0; i < refs.length; i += 300) {
  const part = refs.slice(i, i + 300);
  const ids = (t) => part.filter((r) => r.type === t).map((r) => r.id).join(',');
  const q = `[out:json][timeout:120];(${['node', 'way', 'relation'].map((t) => (ids(t) ? `${t}(id:${ids(t)});` : '')).join('')});out tags;`;
  const j = await get(OVERPASS, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' } });
  for (const e of j?.elements ?? []) tags.set(`${e.type}/${e.id}`, e.tags ?? {});
  console.log(`tags ${Math.min(i + 300, refs.length)}/${refs.length}`);
  await sleep(2000);
}
// Wikidata sitelinks (tr/en wiki titles) for items without a direct wikipedia tag.
const qids = [...new Set([...tags.values()].map((t) => t.wikidata).filter((v) => /^Q\d+$/.test(v ?? '')))];
const wd = new Map();
for (let i = 0; i < qids.length; i += 50) {
  const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&sitefilter=trwiki|enwiki&ids=${qids.slice(i, i + 50).join('|')}`);
  for (const [q, e] of Object.entries(j?.entities ?? {})) wd.set(q, { tr: e.sitelinks?.trwiki?.title, en: e.sitelinks?.enwiki?.title });
  await sleep(500);
}
const views = new Map();
async function yearViews(lang, title) {
  const k = `${lang}:${title}`;
  if (views.has(k)) return views.get(k);
  const j = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${lang}.wikipedia/all-access/user/${encodeURIComponent(title.replace(/ /g, '_'))}/monthly/2025110100/2026113000`);
  const n = (j?.items ?? []).reduce((s, x) => s + (x.views ?? 0), 0);
  views.set(k, n); await sleep(150); return n;
}
console.log(`wikidata ${wd.size} items`);
const out = [];
let n = 0;
for (const r of refs) {
  if (++n % 100 === 0) console.log(`views ${n}/${refs.length}`);
  const t = tags.get(r.key); if (!t) continue;
  const arts = [];
  const wp = /^(tr|en):(.+)$/.exec(t.wikipedia ?? ''); if (wp) arts.push([wp[1], wp[2]]);
  const w = wd.get(t.wikidata); if (w?.tr) arts.push(['tr', w.tr]); if (w?.en) arts.push(['en', w.en]);
  let v = 0; const seen = new Set();
  for (const [l, title] of arts) { if (seen.has(`${l}:${title}`)) continue; seen.add(`${l}:${title}`); v += await yearViews(l, title); }
  out.push({ sid: r.sid, views: v, signals: SIGNALS.filter((s) => t[s]).length });
}
writeFileSync(outF, JSON.stringify(out));
console.log(`Done: ${out.length} places, ${out.filter((o) => o.views > 0).length} with page views`);
