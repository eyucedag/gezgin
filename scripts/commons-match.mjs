// Offline matching of harvested Commons files (commons-harvest.mjs) to photoless places.
// Usage: node scripts/commons-match.mjs <places.json> <cells.json> <harvest.json>   -> writes docs/photo-candidates.json
// Strong: file title shares a distinctive (>=4 letters, not generic) word with the place name, within 300 m.
// Weak: place name is only a generic type word (e.g. "Çeşme") and a JPEG whose title has the English/Turkish
// equivalent is within 50 m. All matches are meant to be uploaded as match_unsure.
import { readFileSync, writeFileSync } from 'node:fs';
const [pf, cf, hf] = process.argv.slice(2);
const places = JSON.parse(readFileSync(pf, 'utf8'));
const cells = JSON.parse(readFileSync(cf, 'utf8'));
const harvest = JSON.parse(readFileSync(hf, 'utf8'));
const norm = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const TYPE = { cami: ['mosque', 'cami', 'camii'], camii: ['mosque', 'cami', 'camii'], cesme: ['fountain', 'cesme', 'sebil'], cesmesi: ['fountain', 'cesme'], turbe: ['tomb', 'turbe', 'mausoleum'], turbesi: ['tomb', 'turbe'], kopru: ['bridge', 'kopru'], kopurusu: ['bridge'], kale: ['castle', 'fortress', 'kale'], kalesi: ['castle', 'fortress', 'kale'], saray: ['palace', 'saray'], sarayi: ['palace', 'saray'], kilise: ['church', 'kilise'], kilisesi: ['church', 'kilise'], muze: ['museum', 'muze'], muzesi: ['museum', 'muze'], hamam: ['bath', 'hamam'], hamami: ['bath', 'hamam'], sarnic: ['cistern', 'sarnic'], sarnici: ['cistern'], kule: ['tower', 'kule'], kulesi: ['tower', 'kule'], plaj: ['beach', 'plaj'], plaji: ['beach', 'plaj'], gol: ['lake', 'gol'], golu: ['lake', 'gol'], selale: ['waterfall', 'selale'], selalesi: ['waterfall'], kosk: ['kiosk', 'pavilion', 'kosk'], kosku: ['kiosk', 'pavilion'], tepe: ['hill', 'tepe'], tepesi: ['hill', 'tepe'], mezarlik: ['cemetery', 'mezarlik'], mezarligi: ['cemetery'], anit: ['monument', 'anit'], aniti: ['monument'], heykel: ['statue', 'heykel'], heykeli: ['statue', 'heykel'], sinagog: ['synagogue'], han: ['inn', 'caravanserai', 'han'], hani: ['inn', 'caravanserai', 'han'], park: ['park'], parki: ['park'] };
const STOP = new Set(['park', 'parki', 'camii', 'cami', 'mescidi', 'muzesi', 'cesmesi', 'cesme', 'hamami', 'kalesi', 'koyu', 'plaji', 'turkiye', 'istanbul', 'ankara', 'izmir', ...Object.keys(TYPE)]);
const toks = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
const words = (s) => toks(s).filter((w) => w.length >= 4 && !STOP.has(w));
const dist = (a, b, c, d) => Math.hypot((a - c) * 111320, (b - d) * 111320 * Math.cos((a * Math.PI) / 180));
const out = [];
let strong = 0, weak = 0;
for (const p of places) {
  const c = cells.find((x) => dist(p.lat, p.lng, x.lat, x.lng) < 400);
  const files = (c && harvest[`${c.lat},${c.lng}`]) || [];
  const near = files.filter((f) => /\.jpe?g$/i.test(f.t)).map((f) => ({ ...f, d: dist(p.lat, p.lng, f.la, f.lo) })).sort((a, b) => a.d - b.d);
  const w = words(p.name ?? '');
  let hit = w.length ? near.find((f) => f.d <= 300 && words(f.t).some((x) => w.includes(x))) : null;
  if (hit) strong++;
  else if (!w.length) {
    const types = toks(p.name ?? '').flatMap((t) => TYPE[t] ?? []);
    const cand = types.length ? near.filter((f) => f.d <= 50 && toks(f.t).some((t) => types.includes(t))) : [];
    if (cand.length === 1) { hit = cand[0]; weak++; }
  }
  if (hit) out.push({ sid: p.sid, name: p.name, file: hit.t, d: Math.round(hit.d) });
}
writeFileSync(new URL('../docs/photo-candidates.json', import.meta.url), JSON.stringify(out));
console.log(`matches ${out.length} (strong ${strong}, weak ${weak}) of ${places.length}`);
