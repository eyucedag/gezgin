import { QueryClient } from '@tanstack/react-query';
import { clearOfflineCache, isPersistedKey, restoreOfflineCache, saveOfflineCache, startOfflineCachePersist } from '../offlineCache';

// In-memory stand-in for the device file system.
const mockFiles = new Map<string, string>();
jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc' },
  File: class {
    private key: string;
    constructor(dir: string, name: string) {
      this.key = `${dir}/${name}`;
    }
    get exists() {
      return mockFiles.has(this.key);
    }
    create() {
      mockFiles.set(this.key, '');
    }
    write(text: string) {
      mockFiles.set(this.key, text);
    }
    textSync() {
      const v = mockFiles.get(this.key);
      if (v === undefined) throw new Error('missing');
      return v;
    }
    delete() {
      mockFiles.delete(this.key);
    }
  },
}));

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => mockFiles.clear());

describe('offline cache', () => {
  it('keeps only profile, name and own routes', () => {
    expect(isPersistedKey(['profile', 'mine', 'u1'])).toBe(true);
    expect(isPersistedKey(['profile', 'name', 'u1'])).toBe(true);
    expect(isPersistedKey(['routes', 'list'])).toBe(true);
    expect(isPersistedKey(['routes', 'one', 'r1'])).toBe(true);
    expect(isPersistedKey(['routes', 'active-ids'])).toBe(false);
    expect(isPersistedKey(['messages', 'list'])).toBe(false);
    expect(isPersistedKey(['profile'])).toBe(false);
  });

  it('restores the saved copy for the same user only', () => {
    const a = newClient();
    a.setQueryData(['profile', 'mine', 'u1'], { id: 'u1', username: 'gezgin1' });
    a.setQueryData(['routes', 'list'], [{ id: 'r1' }]);
    a.setQueryData(['messages', 'list'], ['secret']);
    saveOfflineCache(a, 'u1');

    const b = newClient();
    expect(restoreOfflineCache(b, 'u1')).toBe(true);
    expect(b.getQueryData(['profile', 'mine', 'u1'])).toEqual({ id: 'u1', username: 'gezgin1' });
    expect(b.getQueryData(['routes', 'list'])).toEqual([{ id: 'r1' }]);
    expect(b.getQueryData(['messages', 'list'])).toBeUndefined();

    const other = newClient();
    expect(restoreOfflineCache(other, 'u2')).toBe(false);
    expect(other.getQueryData(['routes', 'list'])).toBeUndefined();
  });

  it('ignores a copy older than 30 days, and a cleared or broken copy', () => {
    const a = newClient();
    a.setQueryData(['routes', 'list'], [{ id: 'r1' }]);
    saveOfflineCache(a, 'u1', 0);
    expect(restoreOfflineCache(newClient(), 'u1', 31 * 24 * 60 * 60 * 1000)).toBe(false);

    saveOfflineCache(a, 'u1');
    clearOfflineCache();
    expect(restoreOfflineCache(newClient(), 'u1')).toBe(false);

    mockFiles.set('doc/offline-query-cache.json', '{not json');
    expect(restoreOfflineCache(newClient(), 'u1')).toBe(false);
  });

  it('saves after a persisted query changes, but not when signed out', () => {
    jest.useFakeTimers();
    try {
      const client = newClient();
      let user: string | undefined = 'u1';
      const stop = startOfflineCachePersist(client, () => user);
      client.setQueryData(['messages', 'list'], ['x']);
      jest.advanceTimersByTime(5000);
      expect(mockFiles.size).toBe(0);

      client.setQueryData(['routes', 'list'], [{ id: 'r1' }]);
      jest.advanceTimersByTime(5000);
      expect(mockFiles.size).toBe(1);

      mockFiles.clear();
      user = undefined;
      client.setQueryData(['routes', 'list'], [{ id: 'r2' }]);
      jest.advanceTimersByTime(5000);
      expect(mockFiles.size).toBe(0);
      stop();
    } finally {
      jest.useRealTimers();
    }
  });
});
