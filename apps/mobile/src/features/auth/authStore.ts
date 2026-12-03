import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

interface AuthState {
  initialized: boolean;
  session: Session | null;
  /** True after a password-recovery link: only the reset screen is reachable. */
  recovery: boolean;
  /** Email used at sign-up, shown on the "verify your email" screen. */
  pendingEmail: string | null;
  /** Browsing without an account ("Kayıt olmadan göz at"): map, search and tools only. Not persisted. */
  guest: boolean;
  setGuest: (guest: boolean) => void;
  setSession: (session: Session | null) => void;
  setInitialized: () => void;
  setRecovery: (recovery: boolean) => void;
  setPendingEmail: (email: string | null) => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  initialized: false,
  session: null,
  recovery: false,
  pendingEmail: null,
  guest: false,
  setGuest: (guest) => set({ guest }),
  // Signing in ends guest mode.
  setSession: (session) => set(session ? { session, guest: false } : { session }),
  setInitialized: () => set({ initialized: true }),
  setRecovery: (recovery) => set({ recovery }),
  setPendingEmail: (pendingEmail) => set({ pendingEmail }),
}));

/** True while browsing as a guest (no session). */
export const useIsGuest = () => useAuthStore((s) => !s.session && s.guest);
