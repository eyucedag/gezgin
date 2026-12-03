import { LIMITS, parseBirthDate, publicDisplayName, type ProfileSetupOutput } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uploadJpeg } from '../media/pickImage';
import type { ProfileRow } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export { PhotoTooLargeError } from '../media/pickImage';

export const profileKeys = {
  mine: (userId: string | undefined) => ['profile', 'mine', userId] as const,
  name: (userId: string | undefined) => ['profile', 'name', userId] as const,
};


export function useMyProfile() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: profileKeys.mine(userId),
    enabled: userId !== undefined,
    queryFn: async (): Promise<ProfileRow | null> => {
      const { data, error } = await requireSupabase().from('profiles').select('*').eq('id', userId ?? '').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** The user's private first / last name (null until set — older accounts are asked once). */
export function useMyName() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: profileKeys.name(userId),
    enabled: userId !== undefined,
    queryFn: async (): Promise<{ firstName: string; lastName: string } | null> => {
      const { data, error } = await requireSupabase().from('profile_names').select('first_name, last_name').eq('user_id', userId ?? '').maybeSingle();
      if (error) throw error;
      return data ? { firstName: data.first_name, lastName: data.last_name } : null;
    },
  });
}

async function setMyName(firstName: string, lastName: string) {
  const { error } = await requireSupabase().rpc('set_my_name', { p_first: firstName, p_last: lastName });
  if (error) throw error;
}

export function useSetMyName() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: ({ firstName, lastName }: { firstName: string; lastName: string }) => setMyName(firstName, lastName),
    onSuccess: (_, v) => {
      // Set the cache first so the root guard never sees "profile without name" between the two refetches.
      qc.setQueryData(profileKeys.name(userId), { firstName: v.firstName, lastName: v.lastName });
      return Promise.all([
        qc.invalidateQueries({ queryKey: profileKeys.name(userId) }),
        qc.invalidateQueries({ queryKey: profileKeys.mine(userId) }),
      ]);
    },
  });
}

export function avatarPublicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return requireSupabase().storage.from('avatars').getPublicUrl(path).data.publicUrl;
}

/** Uploads a prepared JPEG to avatars/<uid>/<timestamp>.jpg and returns the storage path. */
export const uploadAvatar = (userId: string, localUri: string) => uploadJpeg('avatars', userId, localUri, LIMITS.avatarMaxBytes);

async function removeAvatar(path: string) {
  await requireSupabase().storage.from('avatars').remove([path]);
}

export interface SaveProfileInput {
  values: ProfileSetupOutput;
  /** New local image to upload; `null` removes the avatar; `undefined` keeps it. */
  avatarLocalUri: string | null | undefined;
  /** Same for the cover photo. */
  coverLocalUri?: string | null | undefined;
}

/** Cover photo: wide, ≤ 1600 px, stored next to the avatar in the user's own folder. */
export const uploadCover = (userId: string, localUri: string) => uploadJpeg('avatars', userId, localUri, LIMITS.avatarMaxBytes * 2, `cover-${Date.now()}`);

export function useSaveProfile(mode: 'create' | 'update') {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async ({ values, avatarLocalUri, coverLocalUri }: SaveProfileInput) => {
      if (!userId) throw new Error('not signed in');
      const sb = requireSupabase();
      const previous = qc.getQueryData<ProfileRow | null>(profileKeys.mine(userId));
      let avatarPath: string | null | undefined;
      if (avatarLocalUri) avatarPath = await uploadAvatar(userId, avatarLocalUri);
      else if (avatarLocalUri === null) avatarPath = null;
      let coverPath: string | null | undefined;
      if (coverLocalUri) coverPath = await uploadCover(userId, coverLocalUri);
      else if (coverLocalUri === null) coverPath = null;
      const birth = parseBirthDate(values.birthDate);

      const common = {
        bio: values.bio,
        city: values.city.trim() === '' ? null : values.city.trim(),
        // An unparsable old birth date is kept rather than erased.
        ...(birth.ok ? { birth_date: birth.iso } : mode === 'create' ? { birth_date: null } : {}),
        accent: values.accent,
        ...(coverPath !== undefined ? { cover_path: coverPath } : {}),
        travel_styles: values.travelStyles,
        languages: values.languages,
        interests: values.interests,
        skills: values.skills,
        custom_skills: values.customSkills,
        ...(avatarPath !== undefined ? { avatar_path: avatarPath } : {}),
      };
      const { error } =
        mode === 'create'
          ? await sb.from('profiles').insert({ id: userId, username: values.username, display_name: publicDisplayName(values.firstName, values.lastName), ...common })
          : await sb.from('profiles').update(common).eq('id', userId);
      if (error) {
        if (avatarPath) await removeAvatar(avatarPath);
        if (coverPath) await removeAvatar(coverPath);
        throw error;
      }
      // The server stores the private name and derives the public display name ("Ece Y.").
      const prevName = qc.getQueryData<{ firstName: string; lastName: string } | null>(profileKeys.name(userId));
      // Only send the name when it changed (or on first setup).
      if (mode === 'create' || !prevName || prevName.firstName !== values.firstName.trim() || prevName.lastName !== values.lastName.trim()) {
        await setMyName(values.firstName, values.lastName);
      }
      if (avatarPath !== undefined && previous?.avatar_path && previous.avatar_path !== avatarPath) {
        await removeAvatar(previous.avatar_path);
      }
      if (coverPath !== undefined && previous?.cover_path && previous.cover_path !== coverPath) {
        await removeAvatar(previous.cover_path);
      }
    },
    onSuccess: (_, { values }) => {
      qc.setQueryData(profileKeys.name(userId), { firstName: values.firstName.trim(), lastName: values.lastName.trim() });
      return Promise.all([
        qc.invalidateQueries({ queryKey: profileKeys.mine(userId) }),
        qc.invalidateQueries({ queryKey: profileKeys.name(userId) }),
        // The profile tab and post cards read the public profile view; without this they showed the old cover/avatar.
        qc.invalidateQueries({ queryKey: ['social'] }),
        qc.invalidateQueries({ queryKey: ['posts'] }),
      ]);
    },
  });
}

/** Privacy switches (visibility, online status, age) saved immediately. */
export function useUpdatePrivacy() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (patch: {
      visibility?: 'public' | 'private';
      show_online?: boolean;
      show_age?: boolean;
      show_travel_stats?: boolean;
      messaging_policy?: 'everyone' | 'nobody';
      show_read_receipts?: boolean;
      push_prefs?: Record<string, boolean>;
      push_show_preview?: boolean;
    }) => {
      const { error } = await requireSupabase().from('profiles').update(patch).eq('id', userId ?? '');
      if (error) throw error;
    },
    // The switch moves at once; a failed save puts it back.
    onMutate: async (patch) => {
      const key = profileKeys.mine(userId);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<ProfileRow | null>(key);
      if (previous) qc.setQueryData<ProfileRow | null>(key, { ...previous, ...patch } as ProfileRow);
      return { previous };
    },
    onError: (_e, _patch, ctx) => {
      if (ctx?.previous) qc.setQueryData(profileKeys.mine(userId), ctx.previous);
    },
    onSettled: () => Promise.all([qc.invalidateQueries({ queryKey: profileKeys.mine(userId) }), qc.invalidateQueries({ queryKey: ['social'] })]),
  });
}

export async function isUsernameAvailable(candidate: string): Promise<boolean> {
  const { data, error } = await requireSupabase().rpc('is_username_available', { candidate });
  if (error) throw error;
  return data;
}
