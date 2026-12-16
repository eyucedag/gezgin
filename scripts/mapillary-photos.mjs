// Finds CC BY-SA street-level Mapillary images close to photoless suggestions and downloads the nearest one.
// Writes <out>/<sid>.jpg and <out>/manifest.json (same shape as commons-photos.mjs plus source:'mapillary',
// file:<image id>) for scripts/upload_commons_photos.py. Resumable: places already in the manifest are skipped.
// Usage: node scripts/mapillary-photos.mjs <places.json> <outdir>   (places.json: [{sid,name,lat,lng}])
// MLY_RADIUS (metres, default 30). The API key is injected by the network proxy; nothing is read from env.
// Matches are only "something was photographed near here", so uploads are flagged match_unsure for admin review.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3].replace(/\/$/, '');
const R = Number(process.env.MLY_RADIUS || 30);
mkdirSync(OUT, { recursive: true });
const mp = `${OUT}/manifest.json`;
const manifest = existsSync(mp) ? JSON.parse(readFileSync(mp, 'utf8')) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dist = (aLat, aLng, bLat, bLng) => {
  const dy = (bLat - aLat) * 111320, dx = (bLng - aLng) * 111320 * Math.cos((aLat * Math.PI) / 180);
  return Math.hypot(dx, dy);
};

async function get(url, binary = false) {
  for (let i = 0; i < 5; i++) {
    let r;
    try { r = await fetch(url); } catch { await sleep(3000); continue; }
    if (r.status === 429 || r.status >= 500) { await sleep(10000 * (i + 1)); continue; }
    if (!r.ok) return null;
    return binary ? Buffer.from(await r.arrayBuffer()) : r.json();
  }
  return null;
}

let ok = 0, none = 0;
for (const [n, p] of places.entries()) {
  if (manifest[p.sid]) continue;
  const dLat = R / 111320, dLng = R / (111320 * Math.cos((p.lat * Math.PI) / 180));
  const bbox = [p.lng - dLng, p.lat - dLat, p.lng + dLng, p.lat + dLat].map((x) => x.toFixed(6)).join(',');
  const j = await get(`https://graph.mapillary.com/images?fields=id,creator,captured_at,thumb_1024_url,computed_geometry,is_pano&bbox=${bbox}&limit=100`);
  if (!j) { console.log(`${n + 1}/${places.length} ${p.name} .. query failed (retry next run)`); continue; }
  const cands = (j.data ?? [])
    .filter((x) => x.thumb_1024_url && x.creator?.username && !x.is_pano && x.computed_geometry?.coordinates)
    .map((x) => ({ ...x, d: dist(p.lat, p.lng, x.computed_geometry.coordinates[1], x.computed_geometry.coordinates[0]) }))
    .filter((x) => x.d <= R)
    .sort((a, b) => a.d - b.d || b.captured_at - a.captured_at);
  const best = cands[0];
  if (!best) { manifest[p.sid] = { skip: 'nofile' }; none++; console.log(`${n + 1}/${places.length} ${p.name} .. none`); writeFileSync(mp, JSON.stringify(manifest, null, 1)); continue; }
  const img = await get(best.thumb_1024_url, true);
  if (!img) { console.log(`${n + 1}/${places.length} ${p.name} .. download failed (retry next run)`); continue; }
  writeFileSync(`${OUT}/${p.sid}.jpg`, img);
  manifest[p.sid] = { name: p.name, author: best.creator.username.slice(0, 60), license: 'CC BY-SA 4.0', file: best.id, source: 'mapillary', dist: Math.round(best.d) };
  writeFileSync(mp, JSON.stringify(manifest, null, 1));
  ok++;
  console.log(`${n + 1}/${places.length} ${p.name} <- ${best.id} (${Math.round(best.d)} m, ${best.creator.username})`);
  await sleep(150);
}
console.log(`Done: ${ok} downloaded, ${none} without nearby imagery`);
