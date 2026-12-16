// Popularity signal: how many geotagged Wikimedia Commons files lie within 200 m of each place (cap 500).
// Usage: node scripts/place-popularity-commons.mjs <places.json> <out.json>   (places.json: [{sid,lat,lng}]) -> [{sid,files}]
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (place popularity)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = process.env.CF_RADIUS || '200';
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = [];
for (const [n, p] of places.entries()) {
  if (n % 100 === 0) console.log(`${n}/${places.length}`);
  let files = null;
  for (let i = 0; i < 6 && files === null; i++) {
    let r; try { r = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=geosearch&gsnamespace=6&gsradius=${R}&gslimit=500&gscoord=${p.lat}|${p.lng}`, { headers: UA }); } catch { await sleep(4000); continue; }
    if (r.status === 429 || r.status === 503) { await sleep((Number(r.headers.get('retry-after')) || 30) * 1000 + 2000); continue; }
    try { files = (JSON.parse(await r.text())?.query?.geosearch ?? []).length; } catch { await sleep(4000); }
  }
  if (files !== null) out.push({ sid: p.sid, files });
  await sleep(250);
}
writeFileSync(process.argv[3], JSON.stringify(out));
console.log(`Done: ${out.length} places, ${out.filter((o) => o.files > 0).length} with files`);
