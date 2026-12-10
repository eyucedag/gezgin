import { ROUTE_MODES, type RouteMode } from "@gezgin/shared";

const isMode = (m: unknown): m is RouteMode =>
  typeof m === "string" && (ROUTE_MODES as readonly string[]).includes(m);

/** The travel types of a route, route message or memory card (older copies only have `mode`). */
export function modesOf(x: { mode?: unknown; modes?: unknown }): RouteMode[] {
  const list = Array.isArray(x.modes) ? x.modes.filter(isMode) : [];
  if (list.length > 0) return list;
  return isMode(x.mode) ? [x.mode] : [];
}

/** "Araba + Karavan" style label. */
export function modesLabel(
  modes: readonly RouteMode[],
  tr: (key: string) => string,
): string {
  return modes.map((m) => tr(`routes.modes.${m}`)).join(" + ");
}

/** Toggles a travel type; the last one cannot be removed (a route needs at least one). */
export function toggleMode(
  modes: readonly RouteMode[],
  m: RouteMode,
): RouteMode[] {
  if (modes.includes(m))
    return modes.length > 1 ? modes.filter((x) => x !== m) : [...modes];
  return [...modes, m];
}
