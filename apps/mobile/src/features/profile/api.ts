import { LIMITS, publicDisplayName, type ProfileSetupOutput } from '@gezgin/shared';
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
}

export function useSaveProfile(mode: 'create' | 'update') {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async ({ values, avatarLocalUri }: SaveProfileInput) => {
      if (!userId) throw new Error('not signed in');
      const sb = requireSupabase();
      const previous = qc.getQueryData<ProfileRow | null>(profileKeys.mine(userId));
      let avatarPath: string | null | undefined;
      if (avatarLocalUri) avatarPath = await uploadAvatar(userId, avatarLocalUri);
      else if (avatarLocalUri === null) avatarPath = null;

      const common = {
        bio: values.bio,
        travel_styles: values.travelStyles,
        languages: values.languages,
        interests: values.interests,
        ...(avatarPath !== undefined ? { avatar_path: avatarPath } : {}),
      };
      const { error } =
        mode === 'create'
          ? await sb.from('profiles').insert({ id: userId, username: values.username, display_name: publicDisplayName(values.firstName, values.lastName), ...common })
          : await sb.from('profiles').update(common).eq('id', userId);
      if (error) {
        if (avatarPath) await removeAvatar(avatarPath);
        throw error;
      }
      // The server stores the private name and derives the public display name ("Ece Y.").
      await setMyName(values.firstName, values.lastName);
      if (avatarPath !== undefined && previous?.avatar_path && previous.avatar_path !== avatarPath) {
        await removeAvatar(previous.avatar_path);
      }
    },
    onSuccess: (_, { values }) => {
      qc.setQueryData(profileKeys.name(userId), { firstName: values.firstName.trim(), lastName: values.lastName.trim() });
      return Promise.all([
        qc.invalidateQueries({ queryKey: profileKeys.mine(userId) }),
        qc.invalidateQueries({ queryKey: profileKeys.name(userId) }),
      ]);
    },
  });
}

export async function isUsernameAvailable(candidate: string): Promise<boolean> {
  const { data, error } = await requireSupabase().rpc('is_username_available', { candidate });
  if (error) throw error;
  return data;
}
