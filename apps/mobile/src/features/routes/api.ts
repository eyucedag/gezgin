import {
  ROUTE_MODES,
  ROUTE_STOP_TYPES,
  type RouteMode,
  type RouteStopType,
} from "@gezgin/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { requireSupabase } from "../../lib/supabase";
import { useAuthStore } from "../auth/authStore";

export const routeKeys = {
  all: ["routes"] as const,
  list: ["routes", "list"] as const,
  one: (id: string) => ["routes", "one", id] as const,
};

const stopSchema = z.object({
  id: z.uuid(),
  position: z.number(),
  name: z.string(),
  stop_type: z.enum(ROUTE_STOP_TYPES),
  place_id: z.uuid().nullable(),
  lng: z.number(),
  lat: z.number(),
  note: z.string(),
  starts_on: z.string().nullable().optional(),
  ends_on: z.string().nullable().optional(),
});
export const routeSchema = z.object({
  id: z.uuid(),
  owner_id: z.uuid(),
  title: z.string(),
  mode: z.enum(ROUTE_MODES),
  /** Every chosen travel type, in order (migration 0063); `mode` is the first. */
  modes: z.array(z.enum(ROUTE_MODES)),
  starts_on: z.string().nullable(),
  ends_on: z.string().nullable(),
  notes: z.string(),
  people_count: z.number().nullable().optional(),
  stops_version: z.number().optional(),
  updated_at: z.string(),
  route_stops: z.array(stopSchema),
});
export type RouteRow = z.infer<typeof routeSchema>;

const SELECT =
  "id, owner_id, title, mode, modes, starts_on, ends_on, notes, people_count, stops_version, updated_at, route_stops(id, position, name, stop_type, place_id, lng, lat, note, starts_on, ends_on)";
const sortStops = (r: RouteRow): RouteRow => ({
  ...r,
  route_stops: [...r.route_stops].sort((a, b) => a.position - b.position),
});

/** My routes (private to me), newest first. */
export function useMyRoutes() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: routeKeys.list,
    enabled: userId !== undefined,
    queryFn: async (): Promise<RouteRow[]> => {
      const { data, error } = await requireSupabase()
        .from("routes")
        .select(SELECT)
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return z
        .array(routeSchema)
        .parse(data ?? [])
        .map(sortStops);
    },
  });
}

export function useRoute(id: string | undefined) {
  return useQuery({
    queryKey: routeKeys.one(id ?? ""),
    enabled: !!id,
    queryFn: async (): Promise<RouteRow | null> => {
      const { data, error } = await requireSupabase()
        .from("routes")
        .select(SELECT)
        .eq("id", id ?? "")
        .maybeSingle();
      if (error) throw error;
      return data ? sortStops(routeSchema.parse(data)) : null;
    },
  });
}

/** A stop in the editor: either a Gezgin place (resolved on the server) or a free point. */
export interface DraftStop {
  key: string;
  name: string;
  stopType: RouteStopType;
  placeId: string | null;
  lng: number;
  lat: number;
  note: string;
  /** optional ISO dates of the stay at this stop */
  startsOn?: string | null;
  endsOn?: string | null;
}

export interface RouteDraft {
  id: string | null;
  title: string;
  modes: RouteMode[];
  /** ISO dates or null */
  startsOn: string | null;
  endsOn: string | null;
  notes: string;
  stops: DraftStop[];
  /** Stop-list version the edit started from (existing routes); a save from an older version is refused. */
  baseVersion?: number | null;
}

/**
 * save_route accepts SQL NULL for a new route's id and for missing dates, but the generated types mark
 * parameters without a default as non-null strings. This keeps that single cast in one documented place.
 */
const sqlNull = null as unknown as string;

export function useSaveRoute() {
  const qc = useQueryClient();
  return useMutation({
    /** `force`: save even if someone else changed the stops since the edit started. */
    mutationFn: async ({
      force,
      ...d
    }: RouteDraft & { force?: boolean }): Promise<string> => {
      const expected = force || d.baseVersion == null ? null : d.baseVersion;
      const { data, error } = await requireSupabase().rpc("save_route_v2", {
        p_expected_version: expected ?? (null as unknown as number),
        p_id: d.id ?? sqlNull,
        p_title: d.title.trim(),
        p_modes: d.modes,
        p_starts_on: d.startsOn ?? sqlNull,
        p_ends_on: d.endsOn ?? sqlNull,
        p_notes: d.notes.trim(),
        p_stops: d.stops.map((s) =>
          s.placeId
            ? {
                place_id: s.placeId,
                name: s.name.trim(),
                stop_type: s.stopType,
                note: s.note.trim(),
                starts_on: s.startsOn ?? null,
                ends_on: s.endsOn ?? null,
              }
            : {
                name: s.name.trim(),
                stop_type: s.stopType,
                lng: s.lng,
                lat: s.lat,
                note: s.note.trim(),
                starts_on: s.startsOn ?? null,
                ends_on: s.endsOn ?? null,
              },
        ),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: routeKeys.all }),
  });
}

export function useDeleteRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc("delete_route", {
        p_route: id,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: routeKeys.all }),
  });
}

export function useAddPlaceToRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      routeId,
      placeId,
    }: {
      routeId: string;
      placeId: string;
    }) => {
      const { error } = await requireSupabase().rpc("add_route_stop", {
        p_route: routeId,
        p_place: placeId,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: routeKeys.all }),
  });
}
