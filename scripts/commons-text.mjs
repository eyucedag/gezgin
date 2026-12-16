// Dry run: finds Commons photos for places by NAME (text search + category), not only by coordinates.
// Usage: node scripts/commons-text.mjs <places.json> <report.json>   (places: [{sid,name,lat,lng}]). Downloads nothing.
// Accept rule: JPEG whose title contains ALL distinctive words of the name; if the file has coordinates it must be
// within 2 km of the place. Category route: Category:<name> exists -> first JPEG member (within 2 km if it has coordinates).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const UA = { 'User-Agent': 'GezginImport/1.0 (place photo import)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const STOP = new Set(['hostel','hostels','guesthouse','pansiyon','otel','hotel','apart','residence','suites','suite','house','evleri','konaklari','camping','kamping','mocamp','kamp','kampi','yurdu','pension','inn','bahariye', 'aniti', 'anitlari', 'heykeli', 'heykel', 'sanat', 'binasi', 'kavsagi', 'mezarligi', 'eski', 'bisiklet', 'bisikletyolu', 'yolu', 'yollari', 'yolu', 'bike', 'path', 'bulvari', 'kaldirimlari', 'park', 'parki', 'camii', 'cami', 'mescidi', 'muzesi', 'cesmesi', 'cesme', 'hamami', 'kalesi', 'koyu', 'plaji', 'turkiye', 'istanbul', 'ankara', 'izmir', 'caddesi','sokagi','kavsagi','havalimani','airport','street','road','square','istasyonu','station','mezarligi','sehitligi','ormani','sitesi','apartmani','hastanesi','okulu','lisesi','universitesi','baba','dede','sultan','bey','efendi','hanim','pasa','pasha','hatun','sheikh','seyh','mehmet','mehmed','ahmet','ahmed','mustafa','ibrahim','hasan','huseyin','ali','veli','ataturk','kemal','kosku','kosk','kasri','sarayi','saray','kilisesi','kilise','sinagogu','turbesi','turbe','tepesi','dagi','golu','sahili','sahil','plaj','meydani','meydan','medresesi','hani','aniti','heykeli','muze','museum','church','mosque','palace','tower','kulesi','kule','korusu','koru','tabiat','dinlenme','yeri','tesisleri','mezarligi','sarnici','koprusu','kopru','cadde','sokak','merkezi','vakfi','kultur','sanat','galerisi','evi','konagi','yalisi','yali','tarihi','eski','buyuk','kucuk','yeni','nature','bridge','fountain','gate','kapisi','hamam','camisi','mescit','kalesi','kalintilari','harabeleri','nokta','noktasi','alani']);
const words = (s) => norm(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
const dist = (a, b, c, d) => Math.hypot((a - c) * 111320, (b - d) * 111320 * Math.cos((a * Math.PI) / 180));
async function get(params) {
  const url = 'https://commons.wikimedia.org/w/api.php?format=json&action=query&' + new URLSearchParams(params);
  for (let i = 0; i < 8; i++) {
    let r; try { r = await fetch(url, { headers: UA }); } catch { return null; }
    if (r.status === 429 || r.status === 503) { await sleep((Number(r.headers.get('retry-after')) || 30) * 1000 + 2000); continue; }
    return r.ok ? r.json() : null;
  }
  return null;
}
const pick = (pages, p, strict) => {
  const w = words(p.name);
  return Object.values(pages ?? {}).map((f) => ({ t: f.title, c: f.coordinates?.[0] })).filter((f) => /\.jpe?g$/i.test(f.t))
    .filter((f) => !strict || w.every((x) => words(f.t).includes(x)))
    .map((f) => ({ ...f, d: f.c ? dist(p.lat, p.lng, f.c.lat, f.c.lon) : null }))
    .filter((f) => f.d !== null && f.d <= Number(process.env.TX_RADIUS || 300)).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9))[0];
};
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const rep = process.argv[3];
const out = existsSync(rep) ? JSON.parse(readFileSync(rep, 'utf8')) : [];
const seen = new Set(existsSync(rep + '.seen') ? JSON.parse(readFileSync(rep + '.seen', 'utf8')) : []);
for (const [n, p] of places.entries()) {
  if (seen.has(p.sid)) continue;
  seen.add(p.sid);
  if (n % 20 === 0) { writeFileSync(rep, JSON.stringify(out, null, 1)); writeFileSync(rep + '.seen', JSON.stringify([...seen])); }
  const w = words(p.name ?? '');
  if (!w.length) { console.log(`${n + 1} ${p.name} .. skip (generic)`); continue; }
  let hit = null, via = '';
  const s = await get({ generator: 'search', gsrsearch: `${p.name} istanbul`, gsrnamespace: 6, gsrlimit: 15, prop: 'coordinates' });
  hit = pick(s?.query?.pages, p, true); if (hit) via = 'text';
  if (!hit) {
    const c = await get({ generator: 'categorymembers', gcmtitle: `Category:${p.name}`, gcmtype: 'file', gcmlimit: 15, prop: 'coordinates' });
    hit = pick(c?.query?.pages, p, false); if (hit) via = 'category';
  }
  console.log(`${n + 1} ${p.name} .. ${hit ? via + ' <- ' + hit.t + (hit.d != null ? ' (' + Math.round(hit.d) + ' m)' : ' (no coords)') : 'no match'}`);
  if (hit && out.some((o) => o.file === hit.t)) { console.log('  skip: file already used for another place'); hit = null; }
  if (hit) {
    out.push({ sid: p.sid, name: p.name, file: hit.t, via, d: hit.d == null ? null : Math.round(hit.d) });
    if (process.env.UPLOAD_PY) { // download + upload right away (cwd holds gezgin-photos/manifest.json)
      writeFileSync(new URL('../docs/photo-candidates.json', import.meta.url), JSON.stringify([{ sid: p.sid, name: p.name, file: hit.t }]));
      try { execSync(`node ${new URL('./commons-photos.mjs', import.meta.url).pathname}`, { stdio: 'inherit' }); } catch { console.log('download failed'); }
    }
  }
  await sleep(700);
}
writeFileSync(rep, JSON.stringify(out, null, 1));
writeFileSync(rep + '.seen', JSON.stringify([...seen]));
// a file picked for several different places is probably a generic name: drop all of them
const cnt = {}; for (const o of out) cnt[o.file] = (cnt[o.file] ?? 0) + 1;
writeFileSync(rep.replace(/\.json$/, '.final.json'), JSON.stringify(out.filter((o) => cnt[o.file] === 1), null, 1));
console.log(`TEXT DONE ${out.length}/${places.length}`);
