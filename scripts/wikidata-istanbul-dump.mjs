// Dumps Wikidata items with coordinates inside the Istanbul bounding box (labels tr/en + altLabels) for offline name matching.
// Usage: node scripts/wikidata-istanbul-dump.mjs <out.json>  -> [{q,l,lat,lng}]
import { writeFileSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (location check)', Accept: 'application/sparql-results+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];
for (let off = 0; ; off += 5000) {
  const q = `SELECT ?item ?l ?loc WHERE { SERVICE wikibase:box { ?item wdt:P625 ?loc . bd:serviceParam wikibase:cornerSouthWest "Point(27.9 40.7)"^^geo:wktLiteral . bd:serviceParam wikibase:cornerNorthEast "Point(30.0 41.7)"^^geo:wktLiteral . } { ?item rdfs:label ?l } UNION { ?item skos:altLabel ?l } FILTER(LANG(?l) IN ("tr","en","ota")) } LIMIT 5000 OFFSET ${off}`;
  let j = null;
  for (let i = 0; i < 6 && !j; i++) {
    let r; try { r = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(q)}`, { headers: UA }); } catch { await sleep(5000); continue; }
    if (r.status === 429 || r.status === 503 || r.status === 504) { await sleep(((Number(r.headers.get('retry-after')) || 20)) * 1000); continue; }
    if (!r.ok) break;
    try { j = JSON.parse(await r.text()); } catch { await sleep(5000); }
  }
  const b = j?.results?.bindings ?? [];
  for (const x of b) { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(x.loc.value); if (m) rows.push({ q: x.item.value.split('/').pop(), l: x.l.value, lat: +m[2], lng: +m[1] }); }
  console.log(`offset ${off}: ${b.length} rows (total ${rows.length})`);
  if (b.length < 5000) break;
  await sleep(1500);
}
writeFileSync(process.argv[2], JSON.stringify(rows));
console.log(`Done: ${rows.length}`);
