import i18n from '../../../lib/i18n';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { MAP_STYLE_URL } from '../../map/config';
import { OfflineSection } from '../OfflineSection';
import { OfflineTooLargeError, downloadPackage, readMeta, readPackageFile, stopsSignature, useOfflineDownloads } from '../packages';

/** In-memory stand-in for expo-file-system (paths are plain strings). */
const mockFiles = new Map<string, Uint8Array>();
jest.mock('expo-file-system', () => {
  const join = (parts: unknown[]) => parts.map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri)).join('/');
  const under = (dir: string) => [...mockFiles.keys()].some((k) => k.startsWith(`${dir}/`));
  class Directory {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return under(this.uri);
    }
    create() {}
    delete() {
      for (const k of [...mockFiles.keys()]) if (k.startsWith(`${this.uri}/`)) mockFiles.delete(k);
    }
  }
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    write(data: string | Uint8Array) {
      mockFiles.set(this.uri, typeof data === 'string' ? new TextEncoder().encode(data) : data);
    }
    textSync() {
      return new TextDecoder().decode(mockFiles.get(this.uri));
    }
    async bytes() {
      return mockFiles.get(this.uri) ?? new Uint8Array();
    }
  }
  return { Directory, File, Paths: { document: '/doc' } };
});

const t = (k: string, o: Record<string, unknown> = {}): string => i18n.t(k, o);
const stops = [
  { lng: 29.0, lat: 41.0 },
  { lng: 29.03, lat: 41.02 },
];
const style = {
  sources: { openmaptiles: { type: 'vector', url: 'https://tiles.test/planet' }, relief: { type: 'raster', tiles: ['https://r/{z}/{x}/{y}.png'] } },
  layers: [{ id: 'bg' }, { id: 'roads', source: 'openmaptiles' }, { id: 'hills', source: 'relief' }],
  glyphs: 'https://tiles.test/fonts/{fontstack}/{range}.pbf',
  sprite: 'https://tiles.test/sprites/ofm',
};
const fetchMock = jest.fn();
let failOn: string | null = null;

beforeEach(() => {
  mockFiles.clear();
  failOn = null;
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string) => {
    const ok = !(failOn && url.includes(failOn));
    const json = url === MAP_STYLE_URL ? style : url === 'https://tiles.test/planet' ? { tiles: ['https://tiles.test/t/{z}/{x}/{y}.pbf'] } : null;
    return { ok, status: ok ? 200 : 503, json: async () => json, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
  });
  global.fetch = fetchMock as never;
  useOfflineDownloads.setState({ progress: {}, errors: {}, version: 0 });
});

describe('offline package download', () => {
  it('saves a local style, sprites, Turkish-capable glyphs and the corridor tiles', async () => {
    const progress = jest.fn();
    const meta = await downloadPackage('r1', stops, progress, () => false);
    const local = JSON.parse(new TextDecoder().decode(mockFiles.get('/doc/offline/r1/style.json')));
    expect(local.sources).toEqual({ openmaptiles: { type: 'vector', tiles: ['gzoff://tiles/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14 } });
    expect(local.layers.map((l: { id: string }) => l.id)).toEqual(['bg', 'roads']); // relief raster dropped
    expect(local.glyphs).toBe('gzoff://glyphs/{fontstack}/{range}.pbf');
    expect(mockFiles.has('/doc/offline/r1/sprite/ofm@2x.png')).toBe(true);
    expect(mockFiles.has('/doc/offline/r1/glyphs/Noto Sans Bold/256-511.pbf')).toBe(true);
    const tiles = [...mockFiles.keys()].filter((k) => k.includes('/tiles/'));
    expect(tiles.length).toBe(meta.tiles);
    expect(meta).toMatchObject({ routeId: 'r1', maxZoom: 14, signature: stopsSignature(stops) });
    expect(progress).toHaveBeenLastCalledWith(meta.tiles, meta.tiles);
    expect(readMeta('r1')).toEqual(meta);
    // OpenFreeMap asks offline downloaders to identify themselves.
    expect(fetchMock.mock.calls.every(([, init]) => /^GezginApp\//.test(init.headers['User-Agent']))).toBe(true);
    expect(await readPackageFile('r1', 'sprite/ofm.json')).toBe('AQID');
  });

  it('refuses a route too long for one package before downloading anything', async () => {
    // Six zigzags across the whole country: more than 3,000 tiles even at the lowest detail.
    const zig = [[26, 42], [44, 37], [26, 36], [44, 41]] as const;
    const long = Array.from({ length: 6 }, (_, i) => zig.map(([lng, lat]) => ({ lng, lat: lat + i * 0.3 }))).flat();
    await expect(downloadPackage('r1', long, jest.fn(), () => false)).rejects.toBeInstanceOf(OfflineTooLargeError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('removes a half-finished package when a download fails or is cancelled (no tile is written afterwards)', async () => {
    failOn = '/t/14/';
    await expect(downloadPackage('r1', stops, jest.fn(), () => false)).rejects.toThrow('HTTP 503');
    expect(mockFiles.size).toBe(0);
    failOn = null;
    let n = 0;
    await expect(downloadPackage('r1', stops, jest.fn(), () => ++n > 10)).rejects.toThrow('cancelled');
    expect(mockFiles.size).toBe(0);
  });

  it('replaces the previous package of the route', async () => {
    mockFiles.set('/doc/offline/r1/tiles/1/1/1.pbf', new Uint8Array([9]));
    await downloadPackage('r1', stops, jest.fn(), () => false);
    expect(mockFiles.has('/doc/offline/r1/tiles/1/1/1.pbf')).toBe(false);
  });
});

describe('offline map section', () => {
  const open = async () => {
    await render(<OfflineSection routeId="r1" stops={stops} />);
    await fireEvent.press(screen.getByText(t('offline.title')));
  };

  it('downloads, then shows size and date; delete asks first', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await open();
    await fireEvent.press(screen.getByText(t('offline.download')));
    await waitFor(() => expect(screen.getByText(new RegExp(t('offline.ready', { mb: 'X', date: 'Y' }).split('X')[0] ?? ''))).toBeTruthy());
    await fireEvent.press(screen.getByText(t('offline.delete')));
    const buttons = alert.mock.calls[0]?.[2] as { text: string; onPress?: () => void }[];
    await act(async () => buttons.find((b) => b.text === t('offline.delete'))?.onPress?.());
    expect(mockFiles.size).toBe(0);
    expect(screen.getByText(t('offline.download'))).toBeTruthy();
    alert.mockRestore();
  });

  it('warns when the route changed after downloading', async () => {
    await downloadPackage('r1', [stops[0]!, { lng: 29.01, lat: 41.01 }], jest.fn(), () => false);
    await open();
    expect(screen.getByText(t('offline.outdated'))).toBeTruthy();
    expect(screen.getByText(t('offline.update'))).toBeTruthy();
  });

  it('explains a failed download', async () => {
    failOn = '/sprites/';
    await open();
    await fireEvent.press(screen.getByText(t('offline.download')));
    expect(await screen.findByText(t('offline.errors.failed'))).toBeTruthy();
  });

  it('shows nothing for a route without stops', async () => {
    await render(<OfflineSection routeId="r1" stops={[]} />);
    expect(screen.queryByText(t('offline.title'))).toBeNull();
  });
});
