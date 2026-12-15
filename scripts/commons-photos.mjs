// Run on your own computer (Node 18+). Downloads openly licensed Wikimedia Commons photos for the places
// listed in docs/photo-candidates.json and writes them with a manifest into ./gezgin-photos/ and a zip.
// Usage: node scripts/commons-photos.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const UA = { 'User-Agent': 'GezginImport/1.0 (place photo import)' };
const OUT = 'gezgin-photos';
const list = JSON.parse(readFileSync(new URL('../docs/photo-candidates.json', import.meta.url)));
const API = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&';
mkdirSync(OUT, { recursive: true });
const manifestPath = `${OUT}/manifest.json`;
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, binary = false) {
  for (let i = 0; i < 5; i++) {
    let r;
    try { r = await fetch(url, { headers: UA }); } catch { return null; }
    if (r.status === 429 || r.status === 503) { await sleep(20000 * (i + 1)); continue; }
    if (!r.ok) return null;
    return binary ? Buffer.from(await r.arrayBuffer()) : r.json();
  }
  return null;
}

let ok = 0;
for (const [n, p] of list.entries()) {
  if (manifest[p.sid]) continue;
  let file = null;
  if (p.q) {
    const ent = await get(`https://www.wikidata.org/wiki/Special:EntityData/${p.q}.json`);
    file = ent?.entities?.[p.q]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value ?? null;
  }
  if (!file && p.file) file = p.file.replace(/^File:/i, '');
  if (!file && p.cat) {
    const cm = await get(`${API}list=categorymembers&cmtype=file&cmlimit=30&cmtitle=${encodeURIComponent(p.cat)}`);
    file = (cm?.query?.categorymembers ?? []).map((x) => x.title.replace(/^File:/, '')).find((t) => /\.jpe?g$/i.test(t)) ?? null;
  }
  if (!file && p.wp) {
    const [lang, ...t] = p.wp.split(':');
    const w = await get(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=original&titles=${encodeURIComponent(t.join(':'))}`);
    const src = Object.values(w?.query?.pages ?? {})[0]?.original?.source;
    if (src && src.includes('/wikipedia/commons/')) file = decodeURIComponent(src.split('/').pop());
  }
  if (!file || !/\.jpe?g$/i.test(file)) { manifest[p.sid] = { skip: 'nofile' }; continue; }
  const meta = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent('File:' + file)}`);
  const em = Object.values(meta?.query?.pages ?? {})[0]?.imageinfo?.[0]?.extmetadata ?? {};
  const author = (em.Artist?.value ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim().slice(0, 60);
  const licRe = process.env.LOOSE_LIC ? /^(CC BY(?:-SA)? \d\.\d|CC0|Public domain|FAL)/ : /^(CC BY(?:-SA)? \d\.\d|CC0)/;
  const lic = (em.LicenseShortName?.value ?? '').match(licRe)?.[1];
  if (!author || /http/.test(author) || !lic) { manifest[p.sid] = { skip: 'license' }; continue; }
  const img = await get(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, '_'))}?width=1600`, true);
  if (!img) continue;
  writeFileSync(`${OUT}/${p.sid}.jpg`, img);
  manifest[p.sid] = { name: p.name, author, license: lic, file };
  ok++;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
  console.log(`${n + 1}/${list.length} ${p.name} (${lic})`);
  if (process.env.UPLOAD_PY) { try { execSync(`python3 -I ${process.env.UPLOAD_PY} ${OUT} ${p.sid}`, { stdio: 'inherit' }); } catch { console.log('upload failed, retried by next run'); } }
  await sleep(500);
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
console.log(`Done: ${ok} photos. Creating zip...`);
try {
  if (process.platform === 'win32') execSync(`powershell -Command "Compress-Archive -Force -Path ${OUT}\\* -DestinationPath gezgin-photos.zip"`);
  else execSync(`zip -qr gezgin-photos.zip ${OUT}`);
  console.log('Send gezgin-photos.zip');
} catch { console.log(`Zip failed: compress the ${OUT} folder yourself and send it.`); }
