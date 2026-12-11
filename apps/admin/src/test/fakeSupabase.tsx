/**
 * Test double of the browser Supabase client for page tests: table reads return the rows set in `tables`,
 * `rpc` is a spy returning `rpcData` / `rpcErrors`. Every query-builder method is chainable.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';

type Result = { data: unknown; error: unknown };

export const tables: Record<string, unknown[]> = {};
export const rpcData: Record<string, unknown> = {};
export const rpcErrors: Record<string, unknown> = {};
/** Files uploaded and removed through storage, by bucket. */
export const storageLog: { op: 'upload' | 'remove'; bucket: string; paths: string[] }[] = [];

const builder = (table: string) => {
  const rows = (): Result => ({ data: tables[table] ?? [], error: null });
  const chain: object = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'then') return (ok: (r: Result) => unknown, fail: (e: unknown) => unknown) => Promise.resolve(rows()).then(ok, fail);
        if (prop === 'maybeSingle' || prop === 'single') return () => Promise.resolve({ data: tables[table]?.[0] ?? null, error: null });
        return () => chain;
      },
    },
  );
  return chain;
};

export const mfa = {
  getAuthenticatorAssuranceLevel: vi.fn(),
  listFactors: vi.fn(),
  unenroll: vi.fn(async () => ({ data: null, error: null })),
  enroll: vi.fn(),
  challengeAndVerify: vi.fn(),
};

export const supabase = {
  rpc: vi.fn(async (name: string, _args?: unknown): Promise<Result> => ({ data: rpcData[name] ?? null, error: rpcErrors[name] ?? null })),
  from: vi.fn((table: string) => builder(table)),
  storage: {
    from: (bucket: string) => ({
      upload: async (path: string) => {
        storageLog.push({ op: 'upload', bucket, paths: [path] });
        return { data: { path }, error: null };
      },
      remove: async (paths: string[]) => {
        storageLog.push({ op: 'remove', bucket, paths });
        return { data: null, error: null };
      },
      createSignedUrls: async (paths: string[]) => ({ data: paths.map((p) => ({ path: p, signedUrl: `https://files.test/${p}` })), error: null }),
    }),
  },
  auth: {
    getUser: vi.fn(async () => ({ data: { user: { id: 'me' } }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    mfa,
  },
};

export function resetFake() {
  for (const o of [tables, rpcData, rpcErrors]) for (const k of Object.keys(o)) delete o[k];
  storageLog.length = 0;
  vi.clearAllMocks();
}

/** The rpc calls made so far, as [name, args]. */
export const rpcCalls = () => supabase.rpc.mock.calls.map(([name, args]) => [name, args] as const);

export function renderPage(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}
