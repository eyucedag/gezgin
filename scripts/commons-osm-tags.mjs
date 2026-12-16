// Resolves photos for photoless suggestions from the OSM tags the place already carries (wikimedia_commons, image,
// wikidata -> P18/P373). Usage: node scripts/commons-osm-tags.mjs <places.json> <overpass-tags.json> <out.json>
//   places.json: [{sid,name,u (osm url)}]   overpass-tags.json: Overpass `out tags` result
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (place photo import)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 6; i++) {
    let r; try { r = await fetch(url, { headers: UA }); } catch { await sleep(3000); continue; }
    if (r.status === 429 || r.status === 503) { await sleep((Number(r.headers.get('retry-after')) || 30) * 1000 + 2000); continue; }
    return r.ok ? r.json() : null;
  }
  return null;
}
const [placesF, tagsF, outF] = process.argv.slice(2);
const places = JSON.parse(readFileSync(placesF, 'utf8'));
const els = JSON.parse(readFileSync(tagsF, 'utf8')).elements;
const tagOf = new Map(els.map((e) => [`${e.type}/${e.id}`, e.tags ?? {}]));
const isImg = (t) => /\.(jpe?g)$/i.test(t);
async function catFiles(cat) {
  const j = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=categorymembers&cmtype=file&cmlimit=20&cmtitle=${encodeURIComponent(cat)}`);
  return (j?.query?.categorymembers ?? []).map((m) => m.title).filter(isImg);
}
const out = [];
for (const p of places) {
  const m = /\/(node|way|relation)\/(\d+)/.exec(p.u ?? ''); if (!m) continue;
  const t = tagOf.get(`${m[1]}/${m[2]}`); if (!t) continue;
  let file = null, via = '';
  const wc = t.wikimedia_commons ?? (t.image && /commons\.wikimedia\.org\/wiki\/(File:[^?#]+)/.exec(decodeURIComponent(t.image))?.[1]);
  if (wc?.startsWith('File:') && isImg(wc)) { file = wc.replace(/_/g, ' '); via = 'osm-file'; }
  else if (wc?.startsWith('Category:')) { file = (await catFiles(wc.replace(/_/g, ' ')))[0] ?? null; via = 'osm-category'; }
  if (!file && t.wikidata) {
    const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&entity=${t.wikidata}&property=P18`);
    const v = j?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (v && isImg(v)) { file = `File:${v}`; via = 'wikidata-P18'; }
    else {
      const k = await get(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&entity=${t.wikidata}&property=P373`);
      const c = k?.claims?.P373?.[0]?.mainsnak?.datavalue?.value;
      if (c) { file = (await catFiles(`Category:${c}`))[0] ?? null; via = 'wikidata-P373'; }
    }
    await sleep(300);
  }
  console.log(`${p.name} (${t.wikidata ?? '-'}) ${file ? `<- ${file} [${via}]` : 'no file'}`);
  if (file) out.push({ sid: p.sid, name: p.name, file, via });
}
writeFileSync(outF, JSON.stringify(out, null, 1));
console.log(`Done: ${out.length} candidates`);
