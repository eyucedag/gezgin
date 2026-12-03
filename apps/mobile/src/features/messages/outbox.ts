import { create } from "zustand";
import type { PreparedImage } from "../media/pickImage";

/** A message on its way (or failed) that the server does not have yet. */
export type Pending = {
  id: string;
  created_at: string;
  state: "sending" | "failed";
} & (
  | { kind: "text"; body: string }
  | { kind: "photo"; image: PreparedImage }
  | { kind: "location"; lng: number; lat: number }
);

type Updater = Pending[] | ((all: Pending[]) => Pending[]);

interface OutboxState {
  /** Keyed by conversation id, or `to:<user id>` before the conversation exists. */
  byChat: Record<string, Pending[]>;
  update: (key: string, next: Updater) => void;
  /** A new conversation got its id: its unsent messages move under it. */
  rename: (from: string, to: string) => void;
}

/**
 * Unsent and failed messages for the app session, so they stay (with "retry") when the user leaves
 * the chat and comes back. Not saved to disk.
 */
export const useOutbox = create<OutboxState>()((set) => ({
  byChat: {},
  update: (key, next) =>
    set((s) => {
      const current = s.byChat[key] ?? [];
      return {
        byChat: {
          ...s.byChat,
          [key]: typeof next === "function" ? next(current) : next,
        },
      };
    }),
  rename: (from, to) =>
    set((s) => {
      const moving = s.byChat[from];
      if (!moving?.length) return s;
      const { [from]: _gone, ...rest } = s.byChat;
      return { byChat: { ...rest, [to]: [...(rest[to] ?? []), ...moving] } };
    }),
}));

export const outboxKey = (
  conversationId: string | undefined,
  to: string | undefined,
) => conversationId ?? (to ? `to:${to}` : "");
