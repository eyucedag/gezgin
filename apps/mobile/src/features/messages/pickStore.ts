import { create } from 'zustand';

/** Which chat is waiting for a point picked on the map (the map tab shows its "send this location" bar). */
export interface ChatPickTarget {
  conversationId?: string;
  to?: string;
  name?: string;
}

export const useChatLocationPick = create<{ target: ChatPickTarget | null; start: (t: ChatPickTarget) => void; clear: () => void }>()((set) => ({
  target: null,
  start: (target) => set({ target }),
  clear: () => set({ target: null }),
}));
