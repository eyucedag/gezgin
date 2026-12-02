import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import type { PickedAsset } from '../media/pickImage';
import { uploadPhotoSet } from '../photos/api';

export const POST_MEDIA_BUCKET = 'post-media';
export const POST_LIMITS = { shortMax: 2000, blogMax: 20000, titleMin: 3, titleMax: 140, photosMax: 5, commentMax: 1000 } as const;

export const postKeys = {
  all: ['posts'] as const,
  profile: (userId: string) => ['posts', 'profile', userId] as const,
  one: (id: string) => ['posts', 'one', id] as const,
  comments: (id: string) => ['posts', 'comments', id] as const,
  urls: (paths: string) => ['posts', 'urls', paths] as const,
};

const mediaSchema = z.object({ id: z.uuid(), storage_path: z.string(), thumb_path: z.string(), width: z.number(), height: z.number() });
export const postSchema = z.object({
  id: z.uuid(),
  author_id: z.uuid(),
  author_username: z.string(),
  author_name: z.string(),
  author_avatar: z.string().nullable(),
  title: z.string().nullable(),
  body: z.string(),
  status: z.enum(['published', 'hidden']),
  edited_at: z.string().nullable(),
  created_at: z.string(),
  media: z.array(mediaSchema).max(5),
  comment_count: z.number(),
  is_mine: z.boolean(),
});
export type Post = z.infer<typeof postSchema>;
export type PostMedia = z.infer<typeof mediaSchema>;

const PAGE = 20;

/** A profile's posts, newest first, 20 at a time ("load more" uses the last post's time). */
export function useProfilePosts(userId: string | undefined) {
  return useInfiniteQuery({
    queryKey: postKeys.profile(userId ?? ''),
    enabled: !!userId,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<Post[]> => {
      const { data, error } = await requireSupabase().rpc('profile_posts', { p_user: userId ?? '', p_before: pageParam ?? undefined, p_limit: PAGE });
      if (error) throw error;
      return z.array(postSchema).parse(data ?? []);
    },
    getNextPageParam: (last) => (last.length === PAGE ? (last[last.length - 1]?.created_at ?? null) : null),
  });
}

export function usePost(id: string | undefined) {
  return useQuery({
    queryKey: postKeys.one(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<Post | null> => {
      const { data, error } = await requireSupabase().rpc('post_detail', { p_post: id ?? '' });
      if (error) throw error;
      const row = data?.[0];
      return row ? postSchema.parse(row) : null;
    },
  });
}

/** Short-lived signed URLs for post photos (private bucket; storage policy checks who may see the post). */
export function useMediaUrls(paths: string[]) {
  const key = [...paths].sort().join('|');
  return useQuery({
    queryKey: postKeys.urls(key),
    enabled: paths.length > 0,
    staleTime: 45 * 60_000,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data, error } = await requireSupabase().storage.from(POST_MEDIA_BUCKET).createSignedUrls(paths, 3600);
      if (error) throw error;
      return Object.fromEntries((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
    },
  });
}

export const commentSchema = z.object({
  id: z.uuid(),
  author_username: z.string(),
  author_name: z.string(),
  author_avatar: z.string().nullable(),
  body: z.string(),
  edited_at: z.string().nullable(),
  created_at: z.string(),
  is_mine: z.boolean(),
  can_delete: z.boolean(),
});
export type Comment = z.infer<typeof commentSchema>;

export function useComments(postId: string | undefined) {
  return useQuery({
    queryKey: postKeys.comments(postId ?? ''),
    enabled: !!postId,
    queryFn: async (): Promise<Comment[]> => {
      const { data, error } = await requireSupabase().rpc('post_comment_list', { p_post: postId ?? '' });
      if (error) throw error;
      return z.array(commentSchema).parse(data ?? []);
    },
  });
}

/** Validation shared by the composer and the edit screen. Returns an i18n key or null. */
export function validatePost(v: { body: string; title: string; isBlog: boolean; photoCount: number }): string | null {
  const body = v.body.trim();
  const title = v.title.trim();
  if (v.isBlog) {
    if (title.length < POST_LIMITS.titleMin) return 'posts.errors.titleRequired';
    if (title.length > POST_LIMITS.titleMax) return 'posts.errors.titleTooLong';
    if (body.length > POST_LIMITS.blogMax) return 'posts.errors.tooLong';
  } else if (body.length > POST_LIMITS.shortMax) return 'posts.errors.tooLong';
  if (body.length === 0 && v.photoCount === 0) return 'posts.errors.empty';
  if (v.photoCount > POST_LIMITS.photosMax) return 'posts.errors.tooManyPhotos';
  return null;
}

function useInvalidatePosts() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: postKeys.all });
}

export function useCreatePost() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: async ({ body, title, photos }: { body: string; title: string | null; photos: PickedAsset[] }) => {
      if (!userId) throw new Error('not signed in');
      const uploaded = photos.length > 0 ? await uploadPhotoSet(POST_MEDIA_BUCKET, userId, photos) : { photos: [], cleanup: async () => undefined };
      const { data, error } = await requireSupabase().rpc('create_post', { p_body: body.trim(), p_title: title?.trim() || undefined, p_photos: uploaded.photos });
      if (error) {
        await uploaded.cleanup();
        throw error;
      }
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useEditPost() {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: async ({ id, body, title }: { id: string; body: string; title: string | null }) => {
      const { error } = await requireSupabase().rpc('edit_post', { p_post: id, p_body: body.trim(), p_title: title?.trim() || undefined });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

/** Deletes the post, then its files from the user's own folder (best effort; orphan files are harmless). */
export function useDeletePost() {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: async (id: string) => {
      const sb = requireSupabase();
      const { data, error } = await sb.rpc('delete_post', { p_post: id });
      if (error) throw error;
      if (data && data.length > 0) await sb.storage.from(POST_MEDIA_BUCKET).remove(data);
    },
    onSuccess: invalidate,
  });
}

export function useDeletePostPhoto() {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: async (mediaId: string) => {
      const sb = requireSupabase();
      const { data, error } = await sb.rpc('delete_post_photo', { p_media: mediaId });
      if (error) throw error;
      if (data && data.length > 0) await sb.storage.from(POST_MEDIA_BUCKET).remove(data);
    },
    onSuccess: invalidate,
  });
}

type CommentAction = { kind: 'add'; postId: string; body: string } | { kind: 'edit'; id: string; body: string } | { kind: 'delete'; id: string };

export function useCommentAction() {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: async (a: CommentAction) => {
      const sb = requireSupabase();
      const { error } =
        a.kind === 'add'
          ? await sb.rpc('add_comment', { p_post: a.postId, p_body: a.body.trim() })
          : a.kind === 'edit'
            ? await sb.rpc('edit_comment', { p_comment: a.id, p_body: a.body.trim() })
            : await sb.rpc('delete_comment', { p_comment: a.id });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useSetPostStatus() {
  const invalidate = useInvalidatePosts();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'published' | 'hidden' }) => {
      const { error } = await requireSupabase().rpc('admin_set_post_status', { p_post: id, p_status: status });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export interface VisitedPlace {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  lng: number;
  lat: number;
  visited_on: string;
}

export function useProfileVisitedPlaces(userId: string | undefined) {
  return useQuery({
    queryKey: ['posts', 'visited', userId],
    enabled: !!userId,
    queryFn: async (): Promise<VisitedPlace[]> => {
      const { data, error } = await requireSupabase().rpc('profile_visited_places', { p_user: userId ?? '' });
      if (error) throw error;
      return data ?? [];
    },
  });
}
