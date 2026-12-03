import { profileLinkSchema, profileLinksSchema, type ProfileLink } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export const extrasKeys = {
  extras: (userId: string) => ['profile', 'extras', userId] as const,
  verification: (userId: string | undefined) => ['profile', 'verification', userId] as const,
};

/** Unknown or no-longer-valid items are dropped rather than failing the whole profile. */
const safeLinks = (raw: unknown): ProfileLink[] =>
  (Array.isArray(raw) ? raw : []).flatMap((x) => {
    const one = profileLinkSchema.safeParse(x);
    return one.success ? [one.data] : [];
  });

/** Badge (always) and social links (when the viewer may see the profile). */
export function useProfileExtras(userId: string | undefined) {
  return useQuery({
    queryKey: extrasKeys.extras(userId ?? ''),
    enabled: !!userId,
    queryFn: async (): Promise<{ isVerified: boolean; links: ProfileLink[] } | null> => {
      const { data, error } = await requireSupabase().rpc('profile_extras', { p_user: userId ?? '' });
      if (error) throw error;
      const row = data?.[0];
      return row ? { isVerified: row.is_verified, links: safeLinks(row.links) } : null;
    },
  });
}

export function myLinks(raw: unknown): ProfileLink[] {
  return safeLinks(raw);
}

/** Saves my links (the database checks them again). */
export function useSaveLinks() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (links: ProfileLink[]) => {
      const parsed = profileLinksSchema.parse(links);
      const { error } = await requireSupabase().from('profiles').update({ links: parsed }).eq('id', userId ?? '');
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  });
}

const verificationSchema = z.object({
  account_days: z.number(),
  approved_places: z.number(),
  reviews: z.number(),
  min_account_days: z.number(),
  min_approved_places: z.number(),
  min_reviews: z.number(),
  eligible: z.boolean(),
  is_verified: z.boolean().nullable(),
  request: z
    .object({ status: z.enum(['pending', 'approved', 'rejected']), created_at: z.string(), reviewer_note: z.string().nullable() })
    .nullable(),
});
export type MyVerification = z.infer<typeof verificationSchema>;

/** My progress against the thresholds, the badge and my latest request. */
export function useMyVerification() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: extrasKeys.verification(userId),
    enabled: !!userId,
    queryFn: async (): Promise<MyVerification | null> => {
      const { data, error } = await requireSupabase().rpc('my_verification');
      if (error) throw error;
      return data ? verificationSchema.parse(data) : null;
    },
  });
}

export function useRequestVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (note: string) => {
      const { error } = await requireSupabase().rpc('request_verification', { p_note: note.trim() });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['profile', 'verification'] }),
  });
}
