// Downloads the Commons geotagged-file list around given cells ONCE (raw results cached), so matching rules can be
// tuned offline with commons-match.mjs. Usage: node scripts/commons-harvest.mjs <cells.json> <harvest.json>
// cells.json: [{lat,lng}]. Resumable: cells already in harvest.json are skipped.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const UA = { 'User-Agent': 'GezginImport/1.0 (place photo import)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [cellsFile, outFile] = process.argv.slice(2);
const R = process.env.GS_RADIUS || 600;
const cells = JSON.parse(readFileSync(cellsFile, 'utf8'));
const out = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
async function get(url) {
  for (let i = 0; i < 5; i++) {
    let r; try { r = await fetch(url, { headers: UA }); } catch { await sleep(5000); continue; }
    if (r.status === 429 || r.status === 503) { await sleep(20000 * (i + 1)); continue; }
    return r.ok ? r.json() : null;
  }
  return null;
}
let n = 0, next = 0;
async function worker() {
  while (next < cells.length) {
    const c = cells[next++]; const key = `${c.lat},${c.lng}`;
    if (out[key]) continue;
    const g = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=geosearch&gsnamespace=6&gslimit=200&gsradius=${R}&gscoord=${c.lat}|${c.lng}`);
    if (g) out[key] = (g.query?.geosearch ?? []).map((f) => ({ t: f.title, la: f.lat, lo: f.lon }));
    if (++n % 25 === 0) { writeFileSync(outFile, JSON.stringify(out)); console.log(`${Object.keys(out).length}/${cells.length}`); }
    await sleep(300);
  }
}
await Promise.all([worker(), worker()]);
writeFileSync(outFile, JSON.stringify(out));
console.log(`HARVEST DONE ${Object.keys(out).length}/${cells.length}`);
