// Finds Wikidata items with an image (P18) near photoless suggestions and keeps those whose label shares
// distinctive words with the place name. Writes candidates for commons-photos.mjs (field `file`).
// Usage: node scripts/commons-wikidata.mjs <places.json> <out.json>   (places.json: [{sid,name,lat,lng}])
// WD_RADIUS (km, default 0.5). Same word rules as commons-geo.mjs (STOP list copied from there).
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (place photo import)', Accept: 'application/sparql-results+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const STOP = new Set(['hostel','hostels','guesthouse','pansiyon','otel','hotel','apart','residence','suites','suite','house','evleri','konaklari','camping','kamping','mocamp','kamp','kampi','yurdu','pension','inn','bahariye', 'aniti', 'anitlari', 'heykeli', 'heykel', 'sanat', 'binasi', 'kavsagi', 'mezarligi', 'eski', 'bisiklet', 'bisikletyolu', 'yolu', 'yollari', 'yolu', 'bike', 'path', 'bulvari', 'kaldirimlari', 'park', 'parki', 'camii', 'cami', 'mescidi', 'muzesi', 'cesmesi', 'cesme', 'hamami', 'kalesi', 'koyu', 'plaji', 'turkiye', 'istanbul', 'ankara', 'izmir', 'caddesi','sokagi','kavsagi','havalimani','airport','street','road','square','istasyonu','station','mezarligi','sehitligi','ormani','sitesi','apartmani','hastanesi','okulu','lisesi','universitesi','baba','dede','sultan','bey','efendi','hanim','pasa','pasha','hatun','sheikh','seyh','mehmet','mehmed','ahmet','ahmed','mustafa','ibrahim','hasan','huseyin','ali','veli','ataturk','kemal','kosku','kosk','kasri','sarayi','saray','kilisesi','kilise','sinagogu','turbesi','turbe','tepesi','dagi','golu','sahili','sahil','plaj','meydani','meydan','medresesi','hani','aniti','heykeli','muze','museum','church','mosque','palace','tower','kulesi','kule','korusu','koru','tabiat','dinlenme','yeri','tesisleri','mezarligi','sarnici','koprusu','kopru','cadde','sokak','merkezi','vakfi','kultur','sanat','galerisi','evi','konagi','yalisi','yali','tarihi','eski','buyuk','kucuk','yeni','nature','bridge','fountain','gate','kapisi','hamam','camisi','mescit','kalesi','kalintilari','harabeleri','nokta','noktasi','alani']);
const words = (s) => norm(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
async function sparql(q) {
  for (let i = 0; i < 6; i++) {
    let r; try { r = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(q)}`, { headers: UA }); } catch { await sleep(5000); continue; }
    if (r.status === 429 || r.status === 503) { await sleep((Number(r.headers.get('retry-after')) || 30) * 1000 + 2000); continue; }
    return r.ok ? r.json() : null;
  }
  return null;
}
const R = process.env.WD_RADIUS || '0.5';
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = [];
for (const [n, p] of places.entries()) {
  const w = words(p.name ?? '');
  const rawTokens = (p.name ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).length;
  if (!w.length) continue;
  const q = `SELECT ?item ?l ?img ?dist WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${p.lng} ${p.lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "${R}" . bd:serviceParam wikibase:distance ?dist . } ?item wdt:P18 ?img . { ?item rdfs:label ?l } UNION { ?item skos:altLabel ?l } FILTER(LANG(?l) IN ("tr","en","ota","de","fr")) } LIMIT 200`;
  const j = await sparql(q);
  const need = rawTokens >= 3 ? 2 : Math.min(2, new Set(w).size);
  const hits = (j?.results?.bindings ?? []).filter((b) => new Set(words(b.l.value).filter((x) => w.includes(x))).size >= need)
    .sort((a, b) => Number(a.dist.value) - Number(b.dist.value));
  const hit = hits.find((b) => /\.jpe?g$/i.test(b.img.value));
  if (!hit) { console.log(`${n + 1}/${places.length} ${p.name} .. ${j ? 'no match' : 'search failed'}`); await sleep(400); continue; }
  const file = 'File:' + decodeURIComponent(hit.img.value.split('/').pop()).replace(/_/g, ' ');
  out.push({ sid: p.sid, name: p.name, file, via: `wikidata-near ${hit.l.value} ${(Number(hit.dist.value) * 1000) | 0} m` });
  console.log(`${n + 1}/${places.length} ${p.name} <- ${file} (${hit.l.value}, ${(Number(hit.dist.value) * 1000) | 0} m)`);
  await sleep(400);
}
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(`Done: ${out.length} candidates`);
