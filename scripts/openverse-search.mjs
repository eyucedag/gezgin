// Dry-run Openverse search for photoless suggestions (CC0/PDM/CC BY/CC BY-SA). Matches by title words only
// (Openverse has no coordinates), so every candidate needs human review. Writes candidates, uploads nothing.
// Usage: OV_TOKEN=... node scripts/openverse-search.mjs <places.json> <out.json>   (places.json: [{sid,name,lat,lng}])
import { readFileSync, writeFileSync } from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const STOP = new Set(['hostel','hostels','guesthouse','pansiyon','otel','hotel','apart','residence','suites','suite','house','evleri','konaklari','camping','kamping','mocamp','kamp','kampi','yurdu','pension','inn','bahariye', 'aniti', 'anitlari', 'heykeli', 'heykel', 'sanat', 'binasi', 'kavsagi', 'mezarligi', 'eski', 'bisiklet', 'bisikletyolu', 'yolu', 'yollari', 'yolu', 'bike', 'path', 'bulvari', 'kaldirimlari', 'park', 'parki', 'camii', 'cami', 'mescidi', 'muzesi', 'cesmesi', 'cesme', 'hamami', 'kalesi', 'koyu', 'plaji', 'turkiye', 'istanbul', 'ankara', 'izmir', 'caddesi','sokagi','kavsagi','havalimani','airport','street','road','square','istasyonu','station','mezarligi','sehitligi','ormani','sitesi','apartmani','hastanesi','okulu','lisesi','universitesi','baba','dede','sultan','bey','efendi','hanim','pasa','pasha','hatun','sheikh','seyh','mehmet','mehmed','ahmet','ahmed','mustafa','ibrahim','hasan','huseyin','ali','veli','ataturk','kemal','kosku','kosk','kasri','sarayi','saray','kilisesi','kilise','sinagogu','turbesi','turbe','tepesi','dagi','golu','sahili','sahil','plaj','meydani','meydan','medresesi','hani','aniti','heykeli','muze','museum','church','mosque','palace','tower','kulesi','kule','korusu','koru','tabiat','dinlenme','yeri','tesisleri','mezarligi','sarnici','koprusu','kopru','cadde','sokak','merkezi','vakfi','kultur','sanat','galerisi','evi','konagi','yalisi','yali','tarihi','eski','buyuk','kucuk','yeni','nature','bridge','fountain','gate','kapisi','hamam','camisi','mescit','kalesi','kalintilari','harabeleri','nokta','noktasi','alani']);
const words = (s) => norm(s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
const H = { Authorization: `Bearer ${process.env.OV_TOKEN}`, 'User-Agent': 'GezginImport/1.0 (place photo import)' };
async function search(q) {
  for (let i = 0; i < 5; i++) {
    let r; try { r = await fetch(`https://api.openverse.org/v1/images/?${new URLSearchParams({ q, license: 'cc0,pdm,by,by-sa', page_size: '20', extension: 'jpg' })}`, { headers: H }); } catch { await sleep(5000); continue; }
    if (r.status === 429) { await sleep(20000); continue; }
    return r.ok ? r.json() : null;
  }
  return null;
}
const places = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = [];
for (const [n, p] of places.entries()) {
  const w = words(p.name ?? '');
  const rawTokens = (p.name ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).length;
  if (!w.length) continue;
  const NOLOC = !!process.env.OV_NOLOC; // plain-name query, no Istanbul requirement (needs >= 2 distinctive shared words)
  const j = await search(`${(p.name ?? '').replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim()}${NOLOC ? '' : ' istanbul'}`);
  const need = NOLOC ? Math.max(2, rawTokens >= 3 ? 2 : 0) : rawTokens >= 3 ? 2 : Math.min(2, new Set(w).size);
  const ok = (j?.results ?? []).filter((r) => {
    const t = norm(`${r.title ?? ''} ${(r.tags ?? []).map((x) => x.name).join(' ')}`);
    return new Set(w.filter((x) => t.includes(x))).size >= need && (NOLOC || /istanbul|i̇stanbul|turkey|turkiye/.test(t));
  });
  if (!ok.length) { console.log(`${n + 1}/${places.length} ${p.name} .. ${j ? 'no match' : 'search failed'}`); await sleep(700); continue; }
  const r = ok[0];
  out.push({ sid: p.sid, name: p.name, title: r.title, creator: r.creator, license: `${r.license} ${r.license_version}`, source: r.source, page: r.foreign_landing_url, thumb: r.thumbnail });
  console.log(`${n + 1}/${places.length} ${p.name} <- [${r.source}] ${r.title} (${r.creator}, ${r.license} ${r.license_version})`);
  await sleep(700);
}
writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log(`Done: ${out.length} candidates`);
