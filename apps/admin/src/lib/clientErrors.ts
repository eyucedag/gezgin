import type { Database } from '@gezgin/shared/src/database.types';

export type ClientErrorRow = Database['public']['Tables']['client_errors']['Row'];

export interface ClientErrorGroup {
  key: string;
  message: string;
  screen: string | null;
  source: string;
  count: number;
  fatal: number;
  firstSeen: string;
  lastSeen: string;
  latest: ClientErrorRow;
  platforms: string[];
  versions: string[];
}

/** Same error on the same screen = one group; most recent first. */
export function groupClientErrors(rows: ClientErrorRow[]): ClientErrorGroup[] {
  const groups = new Map<string, ClientErrorGroup>();
  for (const r of rows) {
    const key = `${r.source}|${r.message}|${r.screen ?? ''}`;
    const g = groups.get(key);
    const version = [r.app_version, r.update_id ? r.update_id.slice(0, 8) : null].filter(Boolean).join(' · ');
    const platform = [r.platform, r.os_version].filter(Boolean).join(' ');
    if (!g) {
      groups.set(key, {
        key, message: r.message, screen: r.screen, source: r.source, count: 1, fatal: r.fatal ? 1 : 0,
        firstSeen: r.created_at, lastSeen: r.created_at, latest: r,
        platforms: platform ? [platform] : [], versions: version ? [version] : [],
      });
      continue;
    }
    g.count += 1;
    if (r.fatal) g.fatal += 1;
    if (r.created_at < g.firstSeen) g.firstSeen = r.created_at;
    if (r.created_at > g.lastSeen) {
      g.lastSeen = r.created_at;
      g.latest = r;
    }
    if (platform && !g.platforms.includes(platform)) g.platforms.push(platform);
    if (version && !g.versions.includes(version)) g.versions.push(version);
  }
  return [...groups.values()].sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1));
}
