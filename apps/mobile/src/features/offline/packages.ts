import { Directory, File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { MAP_STYLE_URL } from '../map/config';
import { OFFLINE_LIMITS, planTiles, type LngLat } from './tiles';

/** OpenFreeMap asks for an app-specific User-Agent on offline downloads. */
const USER_AGENT = 'GezginApp/0.1 (+https://eyucedag.github.io/gezgin/)';
const FONTS = ['Noto Sans Regular', 'Noto Sans Italic', 'Noto Sans Bold'] as const;
// Latin, Latin Extended-A (ğ ı ş İ), general punctuation (– ’ …)
const GLYPH_RANGES = ['0-255', '256-511', '8192-8447'] as const;

export class OfflineTooLargeError extends Error {}

export interface OfflineMeta {
  routeId: string;
  createdAt: string;
  maxZoom: number;
  tiles: number;
  bytes: number;
  /** stops the package was made for; a changed route needs a new download */
  signature: string;
}

export const stopsSignature = (stops: LngLat[]) => stops.map((s) => `${s.lng.toFixed(4)},${s.lat.toFixed(4)}`).join(';');

const rootDir = () => new Directory(Paths.document, 'offline');
const packageDir = (routeId: string) => new Directory(Paths.document, 'offline', routeId);

function fileAt(routeId: string, path: string): File {
  const parts = path.split('/');
  const name = parts.pop() ?? '';
  const dir = new Directory(packageDir(routeId), ...parts);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return new File(dir, name);
}

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

type Style = {
  sources: Record<string, { type: string; url?: string; tiles?: string[]; minzoom?: number; maxzoom?: number }>;
  layers: { id: string; source?: string }[];
  glyphs?: string;
  sprite?: string;
};

export function readMeta(routeId: string): OfflineMeta | null {
  try {
    const f = new File(packageDir(routeId), 'meta.json');
    return f.exists ? (JSON.parse(f.textSync()) as OfflineMeta) : null;
  } catch {
    return null;
  }
}

export function deletePackage(routeId: string) {
  const d = packageDir(routeId);
  if (d.exists) d.delete();
}

/** Total size of all offline packages (for the settings / route screens). */
export function offlineUsage(): { packages: number; bytes: number } {
  const root = rootDir();
  if (!root.exists) return { packages: 0, bytes: 0 };
  let packages = 0;
  let bytes = 0;
  for (const item of root.list()) {
    if (item instanceof Directory) {
      const m = readMeta(item.name);
      if (m) {
        packages += 1;
        bytes += m.bytes;
      }
    }
  }
  return { packages, bytes };
}

/**
 * Downloads everything the map needs to show this route without internet: a style that points to local files,
 * sprites, glyphs and the corridor tiles. Respects the OpenFreeMap limits; removes partial downloads on failure.
 */
export async function downloadPackage(routeId: string, stops: LngLat[], onProgress: (done: number, total: number) => void, isCancelled: () => boolean): Promise<OfflineMeta> {
  const plan = planTiles(stops);
  if (!plan) throw new OfflineTooLargeError('route too long for one offline package');
  deletePackage(routeId);
  let bytes = 0;
  const save = async (path: string, data: Uint8Array) => {
    bytes += data.byteLength;
    if (bytes > OFFLINE_LIMITS.maxBytes) throw new OfflineTooLargeError('package over 50 MB');
    await fileAt(routeId, path).write(data);
  };
  try {
    const style = await fetchJson<Style>(MAP_STYLE_URL);
    const vector = style.sources.openmaptiles;
    const tileJson = vector?.url ? await fetchJson<{ tiles: string[] }>(vector.url) : null;
    const template = tileJson?.tiles[0] ?? vector?.tiles?.[0];
    if (!template || !style.sprite || !style.glyphs) throw new Error('unexpected style');

    // Local style: vector tiles, glyphs and sprites from the package; the low-zoom relief raster is dropped.
    const local: Style = {
      ...style,
      sources: Object.fromEntries(
        Object.entries(style.sources)
          .filter(([, s]) => s.type === 'vector')
          .map(([k, s]) => [k, { type: 'vector', tiles: ['gzoff://tiles/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: plan.maxZoom }]),
      ),
      layers: style.layers.filter((l) => !l.source || l.source === 'openmaptiles'),
      glyphs: 'gzoff://glyphs/{fontstack}/{range}.pbf',
      sprite: 'gzoff://sprite/ofm',
    };
    await save('style.json', new TextEncoder().encode(JSON.stringify(local)));
    for (const suffix of ['.json', '@2x.json', '.png', '@2x.png']) await save(`sprite/ofm${suffix}`, await fetchBytes(`${style.sprite}${suffix}`));
    for (const font of FONTS)
      for (const range of GLYPH_RANGES)
        await save(`glyphs/${font}/${range}.pbf`, await fetchBytes(style.glyphs.replace('{fontstack}', encodeURIComponent(font)).replace('{range}', range)));

    const total = plan.tiles.length;
    let done = 0;
    let next = 0;
    const worker = async () => {
      while (next < total) {
        if (isCancelled()) throw new Error('cancelled');
        const key = plan.tiles[next++] as string;
        const [z, x, y] = key.split('/');
        await save(`tiles/${key}.pbf`, await fetchBytes(template.replace('{z}', z ?? '').replace('{x}', x ?? '').replace('{y}', y ?? '')));
        done += 1;
        if (done % 20 === 0 || done === total) onProgress(done, total);
      }
    };
    await Promise.all(Array.from({ length: OFFLINE_LIMITS.parallel }, worker));

    const meta: OfflineMeta = { routeId, createdAt: new Date().toISOString(), maxZoom: plan.maxZoom, tiles: total, bytes, signature: stopsSignature(stops) };
    await fileAt(routeId, 'meta.json').write(JSON.stringify(meta));
    return meta;
  } catch (e) {
    deletePackage(routeId);
    throw e;
  }
}

/** Reads a file the map page asked for (path already checked against OFFLINE_PATH) as base64, or null. */
export async function readPackageFile(routeId: string, path: string): Promise<string | null> {
  const parts = path.split('/');
  const name = parts.pop() ?? '';
  const f = new File(new Directory(packageDir(routeId), ...parts), name);
  if (!f.exists) return null;
  return toBase64(await f.bytes());
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    out += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    out += c === undefined ? '=' : B64[c & 63];
  }
  return out;
}

interface DownloadState {
  progress: Record<string, { done: number; total: number } | undefined>;
  errors: Record<string, string | undefined>;
  version: number;
  start: (routeId: string, stops: LngLat[]) => void;
  cancel: (routeId: string) => void;
  remove: (routeId: string) => void;
}

const cancelled = new Set<string>();

/** Download progress per route; `version` bumps when packages change so screens re-read their meta. */
export const useOfflineDownloads = create<DownloadState>()((set, get) => ({
  progress: {},
  errors: {},
  version: 0,
  start: (routeId, stops) => {
    if (get().progress[routeId]) return;
    cancelled.delete(routeId);
    set((s) => ({ progress: { ...s.progress, [routeId]: { done: 0, total: 0 } }, errors: { ...s.errors, [routeId]: undefined } }));
    void downloadPackage(
      routeId,
      stops,
      (done, total) => set((s) => ({ progress: { ...s.progress, [routeId]: { done, total } } })),
      () => cancelled.has(routeId),
    )
      .then(() => set((s) => ({ progress: { ...s.progress, [routeId]: undefined }, version: s.version + 1 })))
      .catch((e: unknown) =>
        set((s) => ({
          progress: { ...s.progress, [routeId]: undefined },
          errors: { ...s.errors, [routeId]: cancelled.has(routeId) ? undefined : e instanceof OfflineTooLargeError ? 'offline.errors.tooLarge' : 'offline.errors.failed' },
          version: s.version + 1,
        })),
      );
  },
  cancel: (routeId) => {
    cancelled.add(routeId);
  },
  remove: (routeId) => {
    deletePackage(routeId);
    set((s) => ({ version: s.version + 1 }));
  },
}));
