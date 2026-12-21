// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// router.ts keeps its history position in module state: load a fresh copy per test.
// Every fresh copy registers its own `hashchange` listener on window; drop the old ones so copies do not interfere.
const installed: EventListener[] = [];
const realAdd = window.addEventListener.bind(window);
window.addEventListener = ((type: string, fn: EventListener, opts?: boolean | AddEventListenerOptions) => {
  if (type === 'hashchange' && opts === undefined) installed.push(fn);
  realAdd(type, fn, opts);
}) as typeof window.addEventListener;
async function load() {
  for (const fn of installed.splice(0)) window.removeEventListener('hashchange', fn);
  vi.resetModules();
  const router = await import('../router');
  const list = await import('../listState');
  return { router, list };
}
const hashChange = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
// jsdom fires `hashchange` itself when the hash is assigned; unlike browsers it copies the previous entry's state
// into the new entry, so clear it the way a real fragment navigation leaves it.
const navigate = (hash: string) => {
  const done = new Promise<void>((r) => window.addEventListener('hashchange', () => r(), { once: true }));
  window.location.hash = hash;
  window.history.replaceState(null, '');
  return done;
};

describe('back navigation', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#/');
  });
  afterEach(cleanup);

  it('goes to the fallback when the tab opened on this page', async () => {
    const { router } = await load();
    expect(router.canGoBack()).toBe(false);
    router.goBack('#/x');
    expect(window.location.hash).toBe('#/x');
  });

  it('goes back in history after an in-app navigation, and tells fresh navigation from traversal', async () => {
    const { router } = await load();
    await navigate('#/a');
    expect(router.canGoBack()).toBe(true);
    expect(router.lastNavWasTraversal()).toBe(false);
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    router.goBack('#/fallback');
    expect(back).toHaveBeenCalledOnce();
    // Browser traversal: the entry already carries its stamp.
    window.history.replaceState({ gzIdx: 0 }, '', '#/');
    hashChange();
    expect(router.lastNavWasTraversal()).toBe(true);
    expect(router.canGoBack()).toBe(false);
    back.mockRestore();
  });

  it('keeps filters only when the user comes back, not on a fresh visit', async () => {
    const { router, list } = await load();
    await navigate('#/list'); // fresh navigation
    const first = renderHook(() => list.useRemembered('k', ''));
    act(() => first.result.current[1]('abc'));
    expect(first.result.current[0]).toBe('abc');
    first.unmount();
    // back from a detail page
    window.history.replaceState({ gzIdx: 1 }, '', '#/list');
    hashChange();
    expect(router.lastNavWasTraversal()).toBe(true);
    expect(renderHook(() => list.useRemembered('k', '')).result.current[0]).toBe('abc');
    // opened again from the menu
    await navigate('#/other');
    expect(renderHook(() => list.useRemembered('k', '')).result.current[0]).toBe('');
  });

  it('supports functional updates', async () => {
    const { list } = await load();
    const h = renderHook(() => list.useRemembered('n', 1));
    act(() => h.result.current[1]((n) => n + 1));
    expect(h.result.current[0]).toBe(2);
  });
});
