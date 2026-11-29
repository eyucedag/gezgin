import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

interface AuthState {
  initialized: boolean;
  session: Session | null;
  /** True after a password-recovery link: only the reset screen is reachable. */
  recovery: boolean;
  /** Email used at sign-up, shown on the "verify your email" screen. */
  pendingEmail: string | null;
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
  setSession: (session) => set({ session }),
  setInitialized: () => set({ initialized: true }),
  setRecovery: (recovery) => set({ recovery }),
  setPendingEmail: (pendingEmail) => set({ pendingEmail }),
}));
