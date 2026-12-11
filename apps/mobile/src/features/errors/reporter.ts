import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';
import { errorKey } from '../../lib/errors';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

/**
 * Automatic error reports (own database, no third-party service; docs/KVKK.md).
 * What is sent: error text and code location, the screen (ids removed), app and device version.
 * Never sent: who the user is (the server stores no user reference), emails, tokens, coordinates.
 * Reports wait on the device while offline or signed out (at most 20, for 7 days). Never throws.
 */
export type ErrorSource = 'render' | 'global' | 'query';

export interface ErrorReport {
  source: ErrorSource;
  fatal: boolean;
  message: string;
  stack: string | null;
  screen: string | null;
  at: number;
}

const QUEUE_KEY = 'gezgin.errorQueue.v1';
const MAX_QUEUE = 20;
const MAX_PER_SESSION = 20;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const IS_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Screen path with ids replaced, so reports group and carry no record ids. */
export function normalizeScreen(path: string | null | undefined): string | null {
  if (!path) return null;
  return (path.split('?')[0] ?? '')
    .replace(UUID, ':id')
    .replace(/\/\d+(?=\/|$)/g, '/:n')
    .slice(0, 200);
}

/** Removes things that must never leave the device inside an error text. */
export function scrub(text: string): string {
  return text
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]')
    .replace(/Bearer\s+[\w.-]+/gi, 'Bearer [token]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-posta]')
    .replace(/-?\d{1,3}\.\d{4,}/g, '[sayı]')
    .replace(UUID, ':id');
}

function describe(error: unknown): { message: string; stack: string | null } {
  if (error instanceof Error) {
    const name = error.name && error.name !== 'Error' ? `${error.name}: ` : '';
    return { message: `${name}${error.message}`, stack: error.stack ?? null };
  }
  if (typeof error === 'string') return { message: error, stack: null };
  try {
    return { message: JSON.stringify(error) ?? String(error), stack: null };
  } catch {
    return { message: String(error), stack: null };
  }
}

let currentScreen: string | null = null;
export function setCurrentScreen(path: string | null) {
  currentScreen = normalizeScreen(path);
}

export function toReport(error: unknown, source: ErrorSource, fatal: boolean, context?: string, now = Date.now()): ErrorReport | null {
  const d = describe(error);
  const message = scrub(`${context ? `[${context}] ` : ''}${d.message}`).trim().slice(0, 500);
  if (!message) return null;
  return { source, fatal, message, stack: d.stack ? scrub(d.stack).slice(0, 4000) : null, screen: currentScreen, at: now };
}

async function readQueue(): Promise<ErrorReport[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ErrorReport[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(list: ErrorReport[]) {
  try {
    if (list.length === 0) await AsyncStorage.removeItem(QUEUE_KEY);
    else await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(list.slice(-MAX_QUEUE)));
  } catch {
    // Best effort.
  }
}

function deviceInfo() {
  let updateId: string | null = null;
  try {
    updateId = Updates.updateId ?? null;
  } catch {
    updateId = null;
  }
  return {
    p_app_version: Constants.expoConfig?.version ?? undefined,
    p_update_id: updateId ?? undefined,
    p_platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
    p_os_version: String(Platform.Version),
    p_device_model: Device.modelName ?? undefined,
  };
}

/** 'sent' (or refused by the server: dropped), 'later' (offline / signed out: kept). */
async function send(r: ErrorReport): Promise<'sent' | 'later'> {
  if (!useAuthStore.getState().session) return 'later';
  try {
    const { error } = await requireSupabase().rpc('report_client_error', {
      p_source: r.source,
      p_message: r.message,
      p_stack: r.stack ?? undefined,
      p_screen: r.screen ?? undefined,
      p_fatal: r.fatal,
      ...deviceInfo(),
    });
    return error && errorKey(error) === 'errors.network' ? 'later' : 'sent';
  } catch (e) {
    return errorKey(e) === 'errors.network' ? 'later' : 'sent';
  }
}

let flushing: Promise<void> | null = null;

/** Sends the reports waiting on the device (after start, sign-in, or a new report). */
export function flushErrorQueue(now = Date.now()): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    try {
      const before = await readQueue();
      const keep: ErrorReport[] = [];
      for (const r of before.filter((x) => now - x.at < MAX_AGE_MS)) {
        if ((await send(r)) === 'later') keep.push(r);
      }
      // Reports added while sending are kept too.
      const added = (await readQueue()).filter((r) => !before.some((q) => q.at === r.at && q.message === r.message));
      await writeQueue([...keep, ...added]);
    } catch {
      // Best effort.
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

const seen = new Set<string>();

/** Reports an error once per app session (same text and screen). Saved first, so a crash does not lose it. */
export async function reportError(error: unknown, source: ErrorSource, fatal = false, context?: string): Promise<void> {
  try {
    const r = toReport(error, source, fatal, context);
    if (!r) return;
    const key = `${r.source}|${r.message}|${r.screen ?? ''}`;
    if (seen.has(key) || seen.size >= MAX_PER_SESSION) return;
    seen.add(key);
    if (flushing) await flushing;
    await writeQueue([...(await readQueue()), r]);
    await flushErrorQueue();
  } catch {
    // Reporting must never cause another error.
  }
}

/** Test helper: forget what was reported in this session. */
export function resetReporterForTests() {
  seen.clear();
  currentScreen = null;
  flushing = null;
}

const PROGRAMMING_ERRORS = new Set(['ZodError', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError']);

/**
 * Only errors that point to a bug: unexpected data shape (Zod), code errors, server errors (5xx).
 * Not reported: no internet, permission / validation answers and other expected server replies.
 */
export function isReportableQueryError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const e = error as { name?: unknown; status?: unknown };
  if (typeof e.name === 'string' && PROGRAMMING_ERRORS.has(e.name)) return errorKey(error) !== 'errors.network';
  return typeof e.status === 'number' && e.status >= 500;
}

/** First two text parts of a query key without ids (e.g. "routes/one"). */
export function keyLabel(key: QueryKey | undefined): string {
  return (key ?? [])
    .filter((k): k is string => typeof k === 'string' && !IS_UUID.test(k))
    .slice(0, 2)
    .join('/');
}

let installed = false;

/** Global JS errors (crashes) and unexpected query / mutation errors. Call once at app start. */
export function installErrorReporting(client: QueryClient) {
  if (installed) return;
  installed = true;
  if (typeof ErrorUtils !== 'undefined') {
    const previous = ErrorUtils.getGlobalHandler();
    ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
      void reportError(error, 'global', isFatal === true);
      previous(error, isFatal);
    });
  }
  client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error' && isReportableQueryError(event.action.error)) {
      void reportError(event.action.error, 'query', false, keyLabel(event.query.queryKey));
    }
  });
  client.getMutationCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error' && isReportableQueryError(event.action.error)) {
      void reportError(event.action.error, 'query', false, keyLabel(event.mutation.options.mutationKey) || 'mutation');
    }
  });
}
