/**
 * Test double of the Supabase client for screen and hook tests. Use with:
 *   jest.mock('<rel>/lib/supabase', () => require('<rel>/test/fakeSupabase').supabaseModule);
 * Table reads return `fake.tables[name]`; `fake.rpc` is a spy answering from `fake.rpcData` / `fake.rpcErrors`.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

type Result = { data: unknown; error: unknown };

const builder = (table: string) => {
  const rows = (): Result => ({ data: fake.tables[table] ?? [], error: fake.tableErrors[table] ?? null });
  const chain: object = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'then') return (ok: (r: Result) => unknown, fail: (e: unknown) => unknown) => Promise.resolve(rows()).then(ok, fail);
        if (prop === 'maybeSingle' || prop === 'single') return () => Promise.resolve({ data: fake.tables[table]?.[0] ?? null, error: null });
        return (...args: unknown[]) => {
          fake.ops.push({ table, method: String(prop), args });
          return chain;
        };
      },
    },
  );
  return chain;
};

export const fake = {
  tables: {} as Record<string, unknown[]>,
  rpcData: {} as Record<string, unknown>,
  rpcErrors: {} as Record<string, unknown>,
  /** Errors returned by reads and writes of a table. */
  tableErrors: {} as Record<string, unknown>,
  rpc: jest.fn(async (name: string, _args?: unknown): Promise<Result> => ({ data: fake.rpcData[name] ?? null, error: fake.rpcErrors[name] ?? null })),
  removed: [] as { bucket: string; paths: string[] }[],
  /** Query-builder calls, e.g. { table: 'profiles', method: 'update', args: [{ bio: '…' }] }. */
  ops: [] as { table: string; method: string; args: unknown[] }[],
  reset() {
    for (const o of [fake.tables, fake.rpcData, fake.rpcErrors, fake.tableErrors]) for (const k of Object.keys(o)) delete o[k];
    fake.removed.length = 0;
    fake.ops.length = 0;
    fake.rpc.mockClear();
  },
  /** The rpc calls made so far, as [name, args]. */
  calls: () => fake.rpc.mock.calls.map(([name, args]) => [name, args] as const),
  called: (name: string) => fake.rpc.mock.calls.some(([n]) => n === name),
};

const client = {
  rpc: (name: string, args?: unknown) => fake.rpc(name, args),
  from: (table: string) => builder(table),
  storage: {
    from: (bucket: string) => ({
      createSignedUrls: async (paths: string[]) => ({ data: paths.map((p) => ({ path: p, signedUrl: `https://files.test/${p}` })), error: null }),
      remove: async (paths: string[]) => {
        fake.removed.push({ bucket, paths });
        return { data: null, error: null };
      },
    }),
  },
};

export const supabaseModule = { requireSupabase: () => client, supabase: client };

export const newQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

/** Renders a screen part with a fresh query cache and safe-area values (as on an iPhone). */
export const renderWithQuery = (ui: ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={newQueryClient()}>{ui}</QueryClientProvider>
    </SafeAreaProvider>,
  );

export function renderHookWithQuery<T>(hook: () => T, qc: QueryClient = newQueryClient()) {
  return renderHook(hook, { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider> });
}
