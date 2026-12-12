import { dehydrate, hydrate, type DehydratedState, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';

/**
 * Keeps a copy of the few queries the app needs to open without internet (own profile and name, own routes)
 * on the device, so a cold start offline still reaches the map, tools, emergency screen and offline route maps.
 * The copy belongs to one user: it is restored only for that user and deleted on sign-out.
 */
const FILE_NAME = 'offline-query-cache.json';
const VERSION = 1;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const WRITE_DELAY_MS = 1500;

/** Query key prefixes that are kept on the device. */
const PERSISTED: readonly (readonly string[])[] = [
  ['profile', 'mine'],
  ['profile', 'name'],
  ['routes', 'list'],
  ['routes', 'one'],
  // Needed to decide on start whether updated legal texts must be accepted.
  ['kvkk', 'consents'],
];

export function isPersistedKey(key: QueryKey): boolean {
  return PERSISTED.some((prefix) => prefix.every((part, i) => key[i] === part));
}

interface Envelope {
  v: number;
  userId: string;
  savedAt: number;
  state: DehydratedState;
}

const cacheFile = () => new File(Paths.document, FILE_NAME);

function isEnvelope(value: unknown): value is Envelope {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<Envelope>;
  return v.v === VERSION && typeof v.userId === 'string' && typeof v.savedAt === 'number' && typeof v.state === 'object' && v.state !== null && Array.isArray(v.state.queries);
}

/** Restores the saved copy into the query cache if it belongs to `userId` and is not too old. Never throws. */
export function restoreOfflineCache(client: QueryClient, userId: string, now = Date.now()): boolean {
  try {
    const file = cacheFile();
    if (!file.exists) return false;
    const parsed: unknown = JSON.parse(file.textSync());
    if (!isEnvelope(parsed) || parsed.userId !== userId || now - parsed.savedAt > MAX_AGE_MS) return false;
    hydrate(client, parsed.state);
    return true;
  } catch {
    return false;
  }
}

/** Writes the persisted queries of `userId` to the device now. Never throws. */
export function saveOfflineCache(client: QueryClient, userId: string, now = Date.now()) {
  try {
    const state = dehydrate(client, { shouldDehydrateQuery: (q) => q.state.status === 'success' && isPersistedKey(q.queryKey) });
    const envelope: Envelope = { v: VERSION, userId, savedAt: now, state };
    const file = cacheFile();
    file.create({ overwrite: true });
    file.write(JSON.stringify(envelope));
  } catch {
    // Saving is best effort: the app works online without it.
  }
}

/** Deletes the saved copy (sign-out, account deletion). Never throws. */
export function clearOfflineCache() {
  try {
    const file = cacheFile();
    if (file.exists) file.delete();
  } catch {
    // Nothing to delete.
  }
}

/**
 * Saves the copy shortly after a persisted query changes. `getUserId` returns the signed-in user (or undefined
 * when signed out, in which case nothing is written). Returns the unsubscribe function.
 */
export function startOfflineCachePersist(client: QueryClient, getUserId: () => string | undefined): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (!isPersistedKey(event.query.queryKey)) return;
    const changed = (event.type === 'updated' && event.action.type === 'success') || event.type === 'removed';
    if (!changed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      const userId = getUserId();
      if (userId) saveOfflineCache(client, userId);
    }, WRITE_DELAY_MS);
  });
  return () => {
    if (timer) clearTimeout(timer);
    unsubscribe();
  };
}
