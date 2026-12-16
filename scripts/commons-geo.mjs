// Finds Wikimedia Commons photos near photoless OSM suggestions (by coordinates) and keeps only files whose
// title shares a distinctive word with the place name. Writes docs/photo-candidates.json (field `file`) for
// commons-photos.mjs. Usage: node scripts/commons-geo.mjs <places.json>   (places.json: [{sid,name,lat,lng}])
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const UA = { 'User-Agent': 'GezginImport/1.0 (place photo import)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const STOP = new Set(['hostel','hostels','guesthouse','pansiyon','otel','hotel','apart','residence','suites','suite','house','evleri','konaklari','camping','kamping','mocamp','kamp','kampi','yurdu','pension','inn','bahariye', 'aniti', 'anitlari', 'heykeli', 'heykel', 'sanat', 'binasi', 'kavsagi', 'mezarligi', 'eski', 'bisiklet', 'bisikletyolu', 'yolu', 'yollari', 'yolu', 'bike', 'path', 'bulvari', 'kaldirimlari', 'park', 'parki', 'camii', 'cami', 'mescidi', 'muzesi', 'cesmesi', 'cesme', 'hamami', 'kalesi', 'koyu', 'plaji', 'turkiye', 'istanbul', 'ankara', 'izmir', 'caddesi','sokagi','kavsagi','havalimani','airport','street','road','square','istasyonu','station','mezarligi','sehitligi','ormani','sitesi','apartmani','hastanesi','okulu','lisesi','universitesi','baba','dede','sultan','bey','efendi','hanim','pasa','pasha','hatun','sheikh','seyh','mehmet','mehmed','ahmet','ahmed','mustafa','ibrahim','hasan','huseyin','ali','veli','ataturk','kemal','kosku','kosk','kasri','sarayi','saray','kilisesi','kilise','sinagogu','turbesi','turbe','tepesi','dagi','golu','sahili','sahil','plaj','meydani','meydan','medresesi','hani','aniti','heykeli','muze','museum','church','mosque','palace','tower','kulesi','kule','korusu','koru','tabiat','dinlenme','yeri','tesisleri','mezarligi','sarnici','koprusu','kopru','cadde','sokak','merkezi','vakfi','kultur','sanat','galerisi','evi','konagi','yalisi','yali','tarihi','eski','buyuk','kucuk','yeni','nature','bridge','fountain','gate','kapisi','hamam','camisi','mescit','kalesi','kalintilari','harabeleri','nokta','noktasi','alani']);
const words = (s) => norm(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
async function get(url) {
  for (let i = 0; i < 8; i++) {
    let r; try { r = await fetch(url, { headers: UA }); } catch { return null; }
    if (r.status === 429 || r.status === 503) { await sleep((Number(r.headers.get("retry-after")) || 30) * 1000 + 2000); continue; }
    return r.ok ? r.json() : null;
  }
  return null;
}
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = [];
const PIPE = !!process.env.GEO_PIPE; // search one place, then download and upload it right away
const done = existsSync('gezgin-photos/manifest.json') ? JSON.parse(readFileSync('gezgin-photos/manifest.json', 'utf8')) : {};
const candFile = new URL('../docs/photo-candidates.json', import.meta.url);
for (const [n, p] of places.entries()) {
  if (PIPE && done[p.sid]) continue;
  const w = words(p.name ?? '');
  const rawTokens = (p.name ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).length; // names with 3+ words need 2 shared distinctive words
  if (!w.length) continue;
  const g = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=geosearch&gsnamespace=6&gslimit=${process.env.GS_LIMIT||30}&gsradius=${process.env.GS_RADIUS||150}&gscoord=${p.lat}|${p.lng}`);
  const hit = (g?.query?.geosearch ?? []).find((f) => /\.jpe?g$/i.test(f.title) && new Set(words(f.title).filter((x) => w.includes(x))).size >= (rawTokens >= 3 ? 2 : Math.min(2, new Set(w).size)));
  if (!hit) console.log(`${n + 1}/${places.length} ${p.name} .. ${g ? 'no match' : 'search failed'}`);
  if (hit) { out.push({ sid: p.sid, name: p.name, file: hit.title }); console.log(`${n + 1}/${places.length} ${p.name} <- ${hit.title}`);
    if (PIPE) { writeFileSync(candFile, JSON.stringify([out[out.length - 1]])); try { execSync(`node ${new URL('./commons-photos.mjs', import.meta.url).pathname}`, { stdio: 'inherit' }); } catch { console.log('download failed'); } } }
  await sleep(600);
}
if (!PIPE) writeFileSync(candFile, JSON.stringify(out, null, 0));
console.log(`Done geo: ${out.length} matches`);
