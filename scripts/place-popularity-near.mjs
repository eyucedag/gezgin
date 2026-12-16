// Second popularity pass: finds Wikidata items near places that have no page-view data yet (no OSM wikidata tag),
// keeps those whose label shares distinctive words with the place name, and sums tr+en Wikipedia page views.
// Usage: node scripts/place-popularity-near.mjs <places.json> <out.json>   (places.json: [{sid,name,lat,lng}])
// WD_RADIUS km (default 0.3). Output: [{sid,views,item,label}] (only places with views > 0).
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (place popularity)', Accept: 'application/sparql-results+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const STOP = new Set(['hostel','hostels','guesthouse','pansiyon','otel','hotel','apart','residence','suites','suite','house','evleri','konaklari','camping','kamping','mocamp','kamp','kampi','yurdu','pension','inn','bahariye', 'aniti', 'anitlari', 'heykeli', 'heykel', 'sanat', 'binasi', 'kavsagi', 'mezarligi', 'eski', 'bisiklet', 'bisikletyolu', 'yolu', 'yollari', 'yolu', 'bike', 'path', 'bulvari', 'kaldirimlari', 'park', 'parki', 'camii', 'cami', 'mescidi', 'muzesi', 'cesmesi', 'cesme', 'hamami', 'kalesi', 'koyu', 'plaji', 'turkiye', 'istanbul', 'ankara', 'izmir', 'caddesi','sokagi','kavsagi','havalimani','airport','street','road','square','istasyonu','station','mezarligi','sehitligi','ormani','sitesi','apartmani','hastanesi','okulu','lisesi','universitesi','baba','dede','sultan','bey','efendi','hanim','pasa','pasha','hatun','sheikh','seyh','mehmet','mehmed','ahmet','ahmed','mustafa','ibrahim','hasan','huseyin','ali','veli','ataturk','kemal','kosku','kosk','kasri','sarayi','saray','kilisesi','kilise','sinagogu','turbesi','turbe','tepesi','dagi','golu','sahili','sahil','plaj','meydani','meydan','medresesi','hani','aniti','heykeli','muze','museum','church','mosque','palace','tower','kulesi','kule','korusu','koru','tabiat','dinlenme','yeri','tesisleri','mezarligi','sarnici','koprusu','kopru','cadde','sokak','merkezi','vakfi','kultur','sanat','galerisi','evi','konagi','yalisi','yali','tarihi','eski','buyuk','kucuk','yeni','nature','bridge','fountain','gate','kapisi','hamam','camisi','mescit','kalesi','kalintilari','harabeleri','nokta','noktasi','alani']);
const words = (s) => norm(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
async function getJson(url, headers = UA) {
  for (let i = 0; i < 6; i++) {
    let r; try { r = await fetch(url, { headers }); } catch { await sleep(5000); continue; }
    if (r.status === 429 || r.status === 503 || r.status === 504) { await sleep((Number(r.headers.get('retry-after')) || 30) * 1000 + 2000); continue; }
    if (r.status === 404) return null;
    if (!r.ok) return null;
    try { return JSON.parse(await r.text()); } catch { await sleep(5000); continue; }
  }
  return null;
}
const R = process.env.WD_RADIUS || '0.3';
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const views = new Map();
async function yearViews(lang, title) {
  const k = `${lang}:${title}`;
  if (views.has(k)) return views.get(k);
  const j = await getJson(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${lang}.wikipedia/all-access/user/${encodeURIComponent(title.replace(/ /g, '_'))}/monthly/2025110100/2026113000`, { 'User-Agent': UA['User-Agent'] });
  const n = (j?.items ?? []).reduce((s, x) => s + (x.views ?? 0), 0);
  views.set(k, n); await sleep(150); return n;
}
const out = [];
for (const [n, p] of places.entries()) {
  if (n % 50 === 0) console.log(`${n}/${places.length} (${out.length} found)`);
  const w = words(p.name ?? '');
  if (!w.length) continue;
  const rawTokens = (p.name ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).length;
  const q = `SELECT ?item ?l ?dist ?tr ?en WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${p.lng} ${p.lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "${R}" . bd:serviceParam wikibase:distance ?dist . } { ?item rdfs:label ?l } UNION { ?item skos:altLabel ?l } FILTER(LANG(?l) IN ("tr","en","ota","de","fr")) OPTIONAL { ?trA schema:about ?item ; schema:isPartOf <https://tr.wikipedia.org/> ; schema:name ?tr } OPTIONAL { ?enA schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?en } FILTER(BOUND(?tr) || BOUND(?en)) } LIMIT 200`;
  const j = await getJson(`https://query.wikidata.org/sparql?query=${encodeURIComponent(q)}`);
  const need = rawTokens >= 3 ? 2 : Math.min(2, new Set(w).size);
  const hits = (j?.results?.bindings ?? []).filter((b) => new Set(words(b.l.value).filter((x) => w.includes(x))).size >= need).sort((a, b) => Number(a.dist.value) - Number(b.dist.value));
  const hit = hits[0];
  if (hit) {
    let v = 0;
    if (hit.tr) v += await yearViews('tr', hit.tr.value);
    if (hit.en) v += await yearViews('en', hit.en.value);
    if (v > 0) { out.push({ sid: p.sid, views: v, item: hit.item.value.split('/').pop(), label: hit.l.value }); console.log(`${p.name} <- ${hit.l.value} (${v})`); }
  }
  await sleep(400);
}
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(`Done: ${out.length} places got page views`);
