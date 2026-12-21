import { useEffect, useState } from 'react';

/** Minimal hash router (works on GitHub Pages without server rewrites). */
export interface Route {
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
}

function parse(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const [path = '/', qs = ''] = raw.split('?');
  return { path, params: {}, query: new URLSearchParams(qs) };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** Matches "/submission/:id" style patterns. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/');
  const a = path.split('/');
  if (p.length !== a.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    const seg = p[i] ?? '';
    const val = a[i] ?? '';
    if (seg.startsWith(':')) params[seg.slice(1)] = decodeURIComponent(val);
    else if (seg !== val) return null;
  }
  return params;
}

export const go = (to: string) => {
  window.location.hash = to;
};

/**
 * History position inside this site. Every entry we create is stamped (`history.state.gzIdx`) so we can tell
 * "there is an earlier page of ours to go back to" from "the tab was opened straight on this page", and a back/forward
 * traversal (restore the list the way it was) from a fresh navigation (start at the top).
 */
let position = 0;
let traversal = false;
if (typeof window !== 'undefined') {
  const stamped = (window.history.state as { gzIdx?: number } | null)?.gzIdx;
  if (typeof stamped === 'number') position = stamped;
  else window.history.replaceState({ gzIdx: 0 }, '');
  window.addEventListener('hashchange', () => {
    const idx = (window.history.state as { gzIdx?: number } | null)?.gzIdx;
    if (typeof idx === 'number') {
      traversal = true;
      position = idx;
    } else {
      traversal = false;
      position += 1;
      window.history.replaceState({ gzIdx: position }, '');
    }
  });
}

/** True when the last route change was the browser's back/forward (not a clicked link). */
export const lastNavWasTraversal = () => traversal;

/** Goes to the page we came from; opens `fallback` when this page is the first one of the tab. */
export function goBack(fallback: string) {
  if (position > 0) window.history.back();
  else go(fallback);
}
export const canGoBack = () => position > 0;
