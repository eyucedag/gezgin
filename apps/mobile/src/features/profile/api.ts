import { LIMITS, type ProfileSetupOutput } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import type { ProfileRow } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export const profileKeys = {
  mine: (userId: string | undefined) => ['profile', 'mine', userId] as const,
};

export class PhotoTooLargeError extends Error {}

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

export function avatarPublicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return requireSupabase().storage.from('avatars').getPublicUrl(path).data.publicUrl;
}

/** Uploads a prepared JPEG to avatars/<uid>/<timestamp>.jpg and returns the storage path. */
export async function uploadAvatar(userId: string, localUri: string): Promise<string> {
  const body = await new File(localUri).arrayBuffer();
  if (body.byteLength > LIMITS.avatarMaxBytes) throw new PhotoTooLargeError('avatar too large');
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await requireSupabase().storage.from('avatars').upload(path, body, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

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
        display_name: values.displayName,
        bio: values.bio,
        travel_styles: values.travelStyles,
        languages: values.languages,
        interests: values.interests,
        ...(avatarPath !== undefined ? { avatar_path: avatarPath } : {}),
      };
      const { error } =
        mode === 'create'
          ? await sb.from('profiles').insert({ id: userId, username: values.username, ...common })
          : await sb.from('profiles').update(common).eq('id', userId);
      if (error) {
        if (avatarPath) await removeAvatar(avatarPath);
        throw error;
      }
      if (avatarPath !== undefined && previous?.avatar_path && previous.avatar_path !== avatarPath) {
        await removeAvatar(previous.avatar_path);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.mine(userId) }),
  });
}

export async function isUsernameAvailable(candidate: string): Promise<boolean> {
  const { data, error } = await requireSupabase().rpc('is_username_available', { candidate });
  if (error) throw error;
  return data;
}
