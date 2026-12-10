import { z } from "zod";

/** Route details copied into a memory post (server-built, migration 0058). Every field but the title is optional. */
export const routeCardSchema = z.object({
  title: z.string(),
  mode: z.string().optional(),
  modes: z.array(z.string()).optional(),
  starts_on: z.string().nullable().optional(),
  ends_on: z.string().nullable().optional(),
  stop_count: z.number().optional(),
  distance_m: z.number().optional(),
  moving_s: z.number().optional(),
  line: z
    .array(z.tuple([z.number(), z.number()]))
    .max(100)
    .optional(),
});
export type RouteCard = z.infer<typeof routeCardSchema>;

export const ROUTE_CARD_FIELDS = [
  "dates",
  "mode",
  "stops",
  "distance",
  "duration",
  "line",
] as const;
export type RouteCardField = (typeof ROUTE_CARD_FIELDS)[number];

/** Projects [lng, lat] points into a box (keeping proportions, latitude-corrected), as an SVG polyline. */
export function linePoints(
  line: readonly (readonly [number, number])[],
  w: number,
  h: number,
  pad = 8,
): string {
  if (line.length === 0) return "";
  const midLat = line.reduce((s, p) => s + p[1], 0) / line.length;
  const k = Math.cos((midLat * Math.PI) / 180);
  const xs = line.map((p) => p[0] * k);
  const ys = line.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const scale = Math.min(
    (w - 2 * pad) / (maxX - minX || span),
    (h - 2 * pad) / (maxY - minY || span),
  );
  const ox = (w - (maxX - minX) * scale) / 2;
  const oy = (h - (maxY - minY) * scale) / 2;
  return line
    .map(
      (_, i) =>
        `${((xs[i] ?? 0) - minX) * scale + ox},${h - (((ys[i] ?? 0) - minY) * scale + oy)}`,
    )
    .join(" ");
}
