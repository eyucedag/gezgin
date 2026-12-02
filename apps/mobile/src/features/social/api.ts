import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export const socialKeys = {
  all: ['social'] as const,
  profile: (username: string) => ['social', 'profile', username] as const,
  people: (userId: string, kind: PeopleKind) => ['social', 'people', userId, kind] as const,
  requests: ['social', 'requests'] as const,
  blocked: ['social', 'blocked'] as const,
  search: (q: string) => ['social', 'search', q] as const,
  skills: (userId: string) => ['social', 'skills', userId] as const,
  stats: (userId: string) => ['social', 'stats', userId] as const,
};

const skillsSchema = z.object({ skills: z.array(z.string()), custom_skills: z.array(z.string()) });
export type ProfileSkills = z.infer<typeof skillsSchema>;

/** Skill cards of a profile (null when the viewer may not see them). */
export function useProfileSkills(userId: string | undefined) {
  return useQuery({
    queryKey: socialKeys.skills(userId ?? ''),
    enabled: !!userId,
    queryFn: async (): Promise<ProfileSkills | null> => {
      const { data, error } = await requireSupabase().rpc('profile_skills', { p_user: userId ?? '' });
      if (error) throw error;
      const row = data?.[0];
      return row ? skillsSchema.parse(row) : null;
    },
  });
}

const areaSchema = z.object({ code: z.string(), name: z.string() });
const statsSchema = z.object({ place_count: z.number(), countries: z.array(areaSchema), provinces: z.array(areaSchema) });
export type TravelStats = z.infer<typeof statsSchema>;

/** Countries / Türkiye provinces of the places marked "visited" (null = hidden for this viewer). */
export function useTravelStats(userId: string | undefined) {
  return useQuery({
    queryKey: socialKeys.stats(userId ?? ''),
    enabled: !!userId,
    queryFn: async (): Promise<TravelStats | null> => {
      const { data, error } = await requireSupabase().rpc('profile_travel_stats', { p_user: userId ?? '' });
      if (error) throw error;
      const row = data?.[0];
      if (!row) return null;
      const s = statsSchema.parse(row);
      const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'tr-TR');
      return { ...s, countries: [...s.countries].sort(byName), provinces: [...s.provinces].sort(byName) };
    },
  });
}

/** A profile as the server lets the viewer see it (privacy and blocks applied in profile_view). */
export const profileViewSchema = z.object({
  id: z.uuid(),
  username: z.string(),
  display_name: z.string(),
  bio: z.string(),
  avatar_path: z.string().nullable(),
  cover_path: z.string().nullable(),
  accent: z.string(),
  is_private: z.boolean(),
  can_see: z.boolean(),
  city: z.string().nullable(),
  age: z.number().nullable(),
  online: z.boolean().nullable(),
  last_seen_at: z.string().nullable(),
  travel_styles: z.array(z.string()).nullable(),
  languages: z.array(z.string()).nullable(),
  interests: z.array(z.string()).nullable(),
  created_at: z.string(),
  follower_count: z.number(),
  following_count: z.number(),
  follow_status: z.enum(['pending', 'accepted']).nullable(),
  follows_me: z.boolean(),
  is_me: z.boolean(),
  blocked_by_me: z.boolean(),
});
export type ProfileView = z.infer<typeof profileViewSchema>;

export function useProfileView(username: string | undefined) {
  return useQuery({
    queryKey: socialKeys.profile(username ?? ''),
    enabled: !!username,
    queryFn: async (): Promise<ProfileView | null> => {
      const { data, error } = await requireSupabase().rpc('profile_view', { p_username: username ?? '' });
      if (error) throw error;
      const row = data?.[0];
      return row ? profileViewSchema.parse(row) : null;
    },
  });
}

export interface PersonRow {
  id: string;
  username: string;
  display_name: string;
  avatar_path: string | null;
  is_private: boolean;
}
export type PeopleKind = 'followers' | 'following' | 'mutual';

export function useProfilePeople(userId: string | undefined, kind: PeopleKind) {
  return useQuery({
    queryKey: socialKeys.people(userId ?? '', kind),
    enabled: !!userId,
    queryFn: async (): Promise<PersonRow[]> => {
      const { data, error } = await requireSupabase().rpc('profile_people', { p_user: userId ?? '', p_kind: kind });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useFollowRequests() {
  return useQuery({
    queryKey: socialKeys.requests,
    queryFn: async (): Promise<PersonRow[]> => {
      const { data, error } = await requireSupabase().rpc('my_follow_requests');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useBlockedPeople() {
  return useQuery({
    queryKey: socialKeys.blocked,
    queryFn: async (): Promise<PersonRow[]> => {
      const { data, error } = await requireSupabase().rpc('my_blocked_people');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSearchPeople(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: socialKeys.search(q),
    enabled: q.length >= 2,
    staleTime: 30_000,
    queryFn: async (): Promise<PersonRow[]> => {
      const { data, error } = await requireSupabase().rpc('search_people', { p_query: q.slice(0, 60), p_limit: 30 });
      if (error) throw error;
      return data ?? [];
    },
  });
}

type SocialAction =
  | { kind: 'follow'; userId: string }
  | { kind: 'unfollow'; userId: string }
  | { kind: 'accept'; userId: string }
  | { kind: 'decline'; userId: string }
  | { kind: 'block'; userId: string }
  | { kind: 'unblock'; userId: string };

/** Follow / unfollow / accept / decline / block / unblock; refreshes every social view afterwards. */
export function useSocialAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: SocialAction) => {
      const sb = requireSupabase();
      const { error } =
        a.kind === 'follow'
          ? await sb.rpc('follow_user', { p_target: a.userId })
          : a.kind === 'unfollow'
            ? await sb.rpc('unfollow_user', { p_target: a.userId })
            : a.kind === 'accept' || a.kind === 'decline'
              ? await sb.rpc('respond_follow', { p_follower: a.userId, p_accept: a.kind === 'accept' })
              : a.kind === 'block'
                ? await sb.rpc('block_user', { p_target: a.userId })
                : await sb.rpc('unblock_user', { p_target: a.userId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: socialKeys.all }),
  });
}

/** Keeps "online" fresh while the app is in the foreground (server ignores calls closer than 60 s). */
export function usePresenceHeartbeat(enabled: boolean) {
  const userId = useAuthStore((s) => s.session?.user.id);
  useEffect(() => {
    if (!enabled || !userId) return;
    const touch = () => void requireSupabase().rpc('touch_presence').then(() => undefined);
    touch();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') touch();
    }, 120_000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') touch();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled, userId]);
}
