import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { lastNavWasTraversal } from './router';

/**
 * Remembers list screens (filters, sort, scroll position) while the user looks at a detail page, so that
 * "back" lands exactly where they left. Kept in memory only: a page reload starts fresh.
 */
const remembered = new Map<string, unknown>();
const scrolls = new Map<string, { y: number; inner: number }>();

/**
 * useState whose value survives the component being unmounted (keyed). It is restored only when the user comes back with
 * back/forward; opening the list afresh (menu, link) starts from the defaults.
 */
export function useRemembered<T>(key: string, initial: T): [T, (v: T | ((cur: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (lastNavWasTraversal() && remembered.has(key)) return remembered.get(key) as T;
    remembered.delete(key);
    return initial;
  });
  const set = useCallback(
    (v: T | ((cur: T) => T)) =>
      setValue((cur) => {
        const next = typeof v === 'function' ? (v as (c: T) => T)(cur) : v;
        remembered.set(key, next);
        return next;
      }),
    [key],
  );
  return [value, set];
}

const routeKey = () => window.location.hash || '#/';

/**
 * Saves the window scroll (and that of the table card, which scrolls on its own) while the list is on screen and puts it
 * back when the user returns with back/forward. `ready` is true once the rows are rendered; nothing is saved before that,
 * because the short "loading" page would otherwise overwrite the real position.
 */
export function useScrollRestore(ready: boolean, inner?: RefObject<HTMLElement | null>) {
  const key = useRef(routeKey()).current;
  const restore = useRef(lastNavWasTraversal()).current;
  useLayoutEffect(() => {
    if (!ready) return;
    const saved = scrolls.get(key);
    if (restore && saved) {
      window.scrollTo(0, saved.y);
      if (inner?.current) inner.current.scrollTop = saved.inner;
    }
    const save = () => scrolls.set(key, { y: window.scrollY, inner: inner?.current?.scrollTop ?? 0 });
    // Capture: scroll events of the table card do not bubble.
    document.addEventListener('scroll', save, true);
    return () => document.removeEventListener('scroll', save, true);
  }, [ready, key, restore, inner]);
}
