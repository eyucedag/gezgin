import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { z } from "zod";
import { requireSupabase } from "../../lib/supabase";
import { uploadJpeg, type PreparedImage } from "../media/pickImage";
import { useAuthStore } from "../auth/authStore";

export const MESSAGE_MAX = 4000;
const PAGE = 50;
const MESSAGE_COLUMNS =
  "id, conversation_id, sender_id, kind, body, deleted_at, created_at, photo_path, photo_width, photo_height, lng, lat, place_id, location_label, route_id, route_snapshot";
export const MESSAGE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export const messageKeys = {
  all: ["messages"] as const,
  list: ["messages", "list"] as const,
  unread: ["messages", "unread"] as const,
  detail: (id: string) => ["messages", "detail", id] as const,
  thread: (id: string) => ["messages", "thread", id] as const,
  permission: (userId: string) => ["messages", "permission", userId] as const,
  with: (userId: string) => ["messages", "with", userId] as const,
};

const conversationSchema = z.object({
  id: z.uuid(),
  other_id: z.uuid().nullable(),
  other_username: z.string().nullable(),
  other_name: z.string(),
  other_avatar: z.string().nullable(),
  status: z.enum(["active", "request", "declined"]),
  is_request: z.boolean(),
  waiting: z.boolean(),
  last_body: z.string().nullable(),
  last_kind: z.string().nullable(),
  last_deleted: z.boolean().nullable(),
  last_is_mine: z.boolean().nullable(),
  last_message_at: z.string(),
  unread: z.number(),
  archived: z.boolean(),
  /** Set for a route's group chat (other_* are then empty and other_name is the route title). */
  route_id: z.uuid().nullable(),
});
export type Conversation = z.infer<typeof conversationSchema>;

const detailSchema = z.object({
  id: z.uuid(),
  other_id: z.uuid().nullable(),
  other_username: z.string().nullable(),
  other_name: z.string(),
  other_avatar: z.string().nullable(),
  status: z.enum(["active", "request", "declined"]),
  is_request: z.boolean(),
  waiting: z.boolean(),
  can_send: z.boolean(),
  other_read_at: z.string().nullable(),
  archived: z.boolean(),
  route_id: z.uuid().nullable(),
});
export type ConversationDetail = z.infer<typeof detailSchema>;

/** The copy of a route inside a route message (migration 0041): no notes, budget or checklist. */
export const routeSnapshotSchema = z.object({
  title: z.string(),
  mode: z.string(),
  modes: z.array(z.string()).optional(),
  starts_on: z.string().nullable(),
  ends_on: z.string().nullable(),
  stops: z
    .array(
      z.object({
        name: z.string(),
        stop_type: z.string(),
        lng: z.number(),
        lat: z.number(),
      }),
    )
    .max(100),
});
export type RouteSnapshot = z.infer<typeof routeSnapshotSchema>;

const messageSchema = z.object({
  id: z.uuid(),
  conversation_id: z.uuid(),
  sender_id: z.uuid().nullable(),
  kind: z.string(),
  body: z.string(),
  deleted_at: z.string().nullable(),
  created_at: z.string(),
  photo_path: z.string().nullable(),
  photo_width: z.number().nullable(),
  photo_height: z.number().nullable(),
  lng: z.number().nullable(),
  lat: z.number().nullable(),
  place_id: z.uuid().nullable(),
  location_label: z.string().nullable(),
  route_id: z.uuid().nullable(),
  route_snapshot: routeSnapshotSchema.nullable(),
});
export type Message = z.infer<typeof messageSchema>;

export type MessagePermission =
  | "direct"
  | "request"
  | "waiting"
  | "none"
  | "self";

/** All my conversations (requests to me are flagged with `is_request`). */
export function useConversations() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: messageKeys.list,
    enabled: !!userId,
    queryFn: async (): Promise<Conversation[]> => {
      const { data, error } = await requireSupabase().rpc("my_conversations");
      if (error) throw error;
      return z.array(conversationSchema).parse(data ?? []);
    },
  });
}

/** Badge on the Messages tab. */
export function useUnreadMessages() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const q = useQuery({
    queryKey: messageKeys.unread,
    enabled: !!userId,
    refetchInterval: 60_000,
    queryFn: async (): Promise<number> => {
      const { data, error } = await requireSupabase().rpc(
        "unread_message_count",
      );
      if (error) throw error;
      return data ?? 0;
    },
  });
  return q.data ?? 0;
}

export function useConversationDetail(id: string | undefined) {
  return useQuery({
    queryKey: messageKeys.detail(id ?? ""),
    enabled: !!id,
    queryFn: async (): Promise<ConversationDetail | null> => {
      const { data, error } = await requireSupabase().rpc(
        "conversation_detail",
        { p_conversation: id ?? "" },
      );
      if (error) throw error;
      const row = data?.[0];
      return row ? detailSchema.parse(row) : null;
    },
  });
}

/** Messages of a chat, newest first, 50 per page. */
export function useThread(id: string | undefined) {
  return useInfiniteQuery({
    queryKey: messageKeys.thread(id ?? ""),
    enabled: !!id,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<Message[]> => {
      let q = requireSupabase()
        .from("messages")
        .select(MESSAGE_COLUMNS)
        .eq("conversation_id", id ?? "");
      if (pageParam) q = q.lt("created_at", pageParam);
      const { data, error } = await q
        .order("created_at", { ascending: false })
        .limit(PAGE);
      if (error) throw error;
      return z.array(messageSchema).parse(data ?? []);
    },
    getNextPageParam: (last) =>
      last.length === PAGE ? (last[last.length - 1]?.created_at ?? null) : null,
  });
}

export function useMessagePermission(userId: string | undefined) {
  return useQuery({
    queryKey: messageKeys.permission(userId ?? ""),
    enabled: !!userId,
    queryFn: async (): Promise<MessagePermission> => {
      const { data, error } = await requireSupabase().rpc(
        "message_permission",
        { p_user: userId ?? "" },
      );
      if (error) throw error;
      return z
        .enum(["direct", "request", "waiting", "none", "self"])
        .parse(data);
    },
  });
}

/** The existing conversation with someone (null when there is none yet). */
export function useConversationWith(userId: string | undefined) {
  return useQuery({
    queryKey: messageKeys.with(userId ?? ""),
    enabled: !!userId,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await requireSupabase().rpc("conversation_with", {
        p_user: userId ?? "",
      });
      if (error) throw error;
      return data ?? null;
    },
  });
}

function useInvalidateMessages() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: messageKeys.all });
}

/** Sends one message. The id is generated by the caller, so a retry never duplicates. Returns the conversation id. */
export function useSendMessage() {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: async (v: {
      id: string;
      body: string;
      conversationId?: string;
      to?: string;
    }): Promise<string> => {
      const { data, error } = await requireSupabase().rpc("send_message", {
        p_id: v.id,
        p_body: v.body,
        ...(v.conversationId ? { p_conversation: v.conversationId } : {}),
        ...(v.to ? { p_to: v.to } : {}),
      });
      if (error) throw error;
      return z.uuid().parse(data);
    },
    onSuccess: invalidate,
  });
}

type Target = { conversationId?: string; to?: string };
const targetArgs = (v: Target) => ({
  ...(v.conversationId ? { p_conversation: v.conversationId } : {}),
  ...(v.to ? { p_to: v.to } : {}),
});

/** Photo message: uploads the prepared JPEG (EXIF/GPS already removed) to my folder, then sends it. */
export function useSendPhoto() {
  const invalidate = useInvalidateMessages();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (
      v: Target & { id: string; image: PreparedImage; caption?: string },
    ): Promise<string> => {
      if (!userId) throw new Error("not signed in");
      const path = `${userId}/${v.id}.jpg`;
      const sb = requireSupabase();
      // A retry after a failed send finds the file already uploaded.
      const exists = await sb.storage.from("message-photos").exists(path);
      if (!exists.data)
        await uploadJpeg(
          "message-photos",
          userId,
          v.image.uri,
          MESSAGE_PHOTO_MAX_BYTES,
          v.id,
        );
      const { data, error } = await sb.rpc("send_photo_message", {
        p_id: v.id,
        p_photo_path: path,
        p_width: v.image.width,
        p_height: v.image.height,
        p_caption: v.caption ?? "",
        ...targetArgs(v),
      });
      if (error) throw error;
      return z.uuid().parse(data);
    },
    onSuccess: invalidate,
  });
}

/** Location message: a point, or a Gezgin place (the server stores its public point and name). */
export function useSendLocation() {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: async (
      v: Target & { id: string; lng?: number; lat?: number; placeId?: string },
    ): Promise<string> => {
      const { data, error } = await requireSupabase().rpc(
        "send_location_message",
        {
          p_id: v.id,
          ...(v.placeId
            ? { p_place: v.placeId }
            : { p_lng: v.lng, p_lat: v.lat }),
          ...targetArgs(v),
        },
      );
      if (error) throw error;
      return z.uuid().parse(data);
    },
    onSuccess: invalidate,
  });
}

/** Route message: the server copies the route (title, mode, dates, stops) into the message. */
export function useSendRoute() {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: async (
      v: Target & { id: string; routeId: string },
    ): Promise<string> => {
      const { data, error } = await requireSupabase().rpc(
        "send_route_message",
        { p_id: v.id, p_route: v.routeId, ...targetArgs(v) },
      );
      if (error) throw error;
      return z.uuid().parse(data);
    },
    onSuccess: invalidate,
  });
}

/** One message (the shared-route screen); null when it is gone or not mine to read. */
export function useMessage(id: string | undefined) {
  return useQuery({
    queryKey: ["messages", "one", id ?? ""],
    enabled: !!id,
    queryFn: async (): Promise<Message | null> => {
      const { data, error } = await requireSupabase()
        .from("messages")
        .select(MESSAGE_COLUMNS)
        .eq("id", id ?? "")
        .maybeSingle();
      if (error) throw error;
      return data ? messageSchema.parse(data) : null;
    },
  });
}

/** Signed URLs (1 h) for message photos; cached for 50 min. */
export function useMessagePhotoUrls(paths: string[]) {
  const key = [...new Set(paths)].sort();
  return useQuery({
    queryKey: ["messages", "photo-urls", key],
    enabled: key.length > 0,
    staleTime: 50 * 60_000,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data, error } = await requireSupabase()
        .storage.from("message-photos")
        .createSignedUrls(key, 3600);
      if (error) throw error;
      const out: Record<string, string> = {};
      for (const r of data ?? [])
        if (r.path && r.signedUrl) out[r.path] = r.signedUrl;
      return out;
    },
  });
}

export function useMessageAction() {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: async (
      a:
        | { kind: "delete"; id: string; photoPath?: string | null }
        | { kind: "clear"; conversationId: string }
        | { kind: "archive"; conversationId: string; archive: boolean }
        | { kind: "respond"; conversationId: string; accept: boolean },
    ) => {
      const sb = requireSupabase();
      const { error } =
        a.kind === "delete"
          ? await sb.rpc("delete_message", { p_id: a.id })
          : a.kind === "clear"
            ? await sb.rpc("clear_conversation", {
                p_conversation: a.conversationId,
              })
            : a.kind === "archive"
              ? await sb.rpc("archive_conversation", {
                  p_conversation: a.conversationId,
                  p_archive: a.archive,
                })
              : await sb.rpc("respond_message_request", {
                  p_conversation: a.conversationId,
                  p_accept: a.accept,
                });
      if (error) throw error;
      // The message no longer points at the photo; remove the file too (best effort, it is in my own folder).
      if (a.kind === "delete" && a.photoPath)
        await sb.storage.from("message-photos").remove([a.photoPath]);
    },
    onSuccess: invalidate,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { error } = await requireSupabase().rpc("mark_conversation_read", {
        p_conversation: conversationId,
      });
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: messageKeys.list }),
        qc.invalidateQueries({ queryKey: messageKeys.unread }),
      ]),
  });
}

/**
 * One realtime subscription for the signed-in user (mounted once at the root). The server only delivers rows the
 * user may read (RLS), so this sees new / deleted messages of their chats and "read" bumps of their conversations.
 */
export function useMessagesRealtime(enabled: boolean) {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  useEffect(() => {
    if (!enabled || !userId) return;
    const sb = requireSupabase();
    const channel = sb
      .channel(`messages:${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        (payload) => {
          const row = (payload.new ?? {}) as { conversation_id?: unknown };
          const conv =
            typeof row.conversation_id === "string"
              ? row.conversation_id
              : null;
          if (conv)
            void qc.invalidateQueries({ queryKey: messageKeys.thread(conv) });
          void qc.invalidateQueries({ queryKey: messageKeys.list });
          void qc.invalidateQueries({ queryKey: messageKeys.unread });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "conversations" },
        (payload) => {
          const row = (payload.new ?? {}) as { id?: unknown };
          if (typeof row.id === "string")
            void qc.invalidateQueries({ queryKey: messageKeys.detail(row.id) });
          void qc.invalidateQueries({ queryKey: messageKeys.list });
        },
      )
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  }, [enabled, userId, qc]);
}

/** Members of a conversation (for sender names in a route group). */
export function useConversationPeople(
  id: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["messages", "people", id],
    enabled: !!id && enabled,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc(
        "conversation_people",
        { p_conversation: id ?? "" },
      );
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** The group chat of a route I take part in (null until someone has joined the route). */
export function useRouteConversation(routeId: string | undefined) {
  return useQuery({
    queryKey: ["messages", "route", routeId],
    enabled: !!routeId,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc(
        "route_conversation",
        { p_route: routeId ?? "" },
      );
      if (error) throw error;
      return data ?? null;
    },
  });
}
