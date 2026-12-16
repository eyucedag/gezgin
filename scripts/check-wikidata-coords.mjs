// Location sanity check: compares each suggestion's point with the coordinate on its Wikidata item (via the OSM `wikidata` tag).
// Usage: node scripts/check-wikidata-coords.mjs <places.json> <out.json>   places.json: [{sid,name,u (osm url),lat,lng}]
// Output: [{sid,name,q,dist_m,wd:[lat,lng]}] sorted by distance (largest first).
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (location check)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 6; i++) {
    let r; try { r = await fetch(url, { headers: UA }); } catch { await sleep(4000); continue; }
    if (r.status === 429 || r.status === 503) { await sleep((Number(r.headers.get('retry-after')) || 20) * 1000 + 2000); continue; }
    if (!r.ok) return null;
    try { return JSON.parse(await r.text()); } catch { await sleep(4000); }
  }
  return null;
}
const hav = (a, b, c, d) => { const R = 6371000, t = Math.PI / 180, dl = (c - a) * t, dg = (d - b) * t; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const refs = places.map((p) => { const m = /\/(node|way|relation)\/(\d+)/.exec(p.u ?? ''); return m ? { ...p, type: m[1], id: m[2] } : null; }).filter(Boolean);
const q = new Map();
for (let i = 0; i < refs.length; i += 300) {
  const part = refs.slice(i, i + 300);
  for (const t of ['node', 'way', 'relation']) {
    const ids = part.filter((r) => r.type === t).map((r) => r.id); if (!ids.length) continue;
    const j = await get(`https://www.openstreetmap.org/api/0.6/${t}s.json?${t}s=${ids.join(',')}`);
    for (const e of j?.elements ?? []) if (/^Q\d+$/.test(e.tags?.wikidata ?? '')) q.set(`${e.type}/${e.id}`, e.tags.wikidata);
    await sleep(800);
  }
  console.log(`osm ${Math.min(i + 300, refs.length)}/${refs.length} (${q.size} with wikidata)`);
}
const items = refs.filter((r) => q.has(`${r.type}/${r.id}`)).map((r) => ({ ...r, q: q.get(`${r.type}/${r.id}`) }));
const wd = new Map();
const qs = [...new Set(items.map((i) => i.q))];
for (let i = 0; i < qs.length; i += 50) {
  const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${qs.slice(i, i + 50).join('|')}`);
  for (const [id, e] of Object.entries(j?.entities ?? {})) { const v = e.claims?.P625?.[0]?.mainsnak?.datavalue?.value; if (v) wd.set(id, [v.latitude, v.longitude]); }
  console.log(`wikidata ${Math.min(i + 50, qs.length)}/${qs.length} (${wd.size} with coordinates)`);
  await sleep(500);
}
const out = items.filter((i) => wd.has(i.q)).map((i) => ({ sid: i.sid, name: i.name, q: i.q, dist_m: Math.round(hav(i.lat, i.lng, ...wd.get(i.q))), wd: wd.get(i.q) })).sort((a, b) => b.dist_m - a.dist_m);
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(`Done: ${out.length} compared; >100 m: ${out.filter((o) => o.dist_m > 100).length}; >300 m: ${out.filter((o) => o.dist_m > 300).length}`);
