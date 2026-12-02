import { VideoTooLargeError, VideoTooLongError, checkVideo, postSchema, validatePost } from '../api';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

describe('validatePost (one share box)', () => {
  it('needs text or a photo', () => {
    expect(validatePost({ body: '  ', title: '', isBlog: false, photoCount: 0 })).toBe('posts.errors.empty');
    expect(validatePost({ body: '', title: '', isBlog: false, photoCount: 1 })).toBeNull();
  });
  it('blog posts need a title and may be long; short posts may not', () => {
    expect(validatePost({ body: 'x', title: 'ab', isBlog: true, photoCount: 0 })).toBe('posts.errors.titleRequired');
    expect(validatePost({ body: 'x'.repeat(5000), title: 'Likya', isBlog: true, photoCount: 0 })).toBeNull();
    expect(validatePost({ body: 'x'.repeat(2001), title: '', isBlog: false, photoCount: 0 })).toBe('posts.errors.tooLong');
  });
  it('limits photos to five', () => {
    expect(validatePost({ body: 'x', title: '', isBlog: false, photoCount: 6 })).toBe('posts.errors.tooManyPhotos');
  });
});

describe('postSchema', () => {
  it('rejects unknown statuses from the server', () => {
    const base = {
      id: '00000000-0000-4000-8000-000000000001',
      author_id: '00000000-0000-4000-8000-00000000000a',
      author_username: 'ayse',
      author_name: 'Ayşe I.',
      author_avatar: null,
      title: null,
      body: 'Merhaba',
      status: 'published',
      reject_reason: null,
      edited_at: null,
      created_at: '2026-12-02T10:00:00Z',
      media: [],
      comment_count: 0,
      is_mine: true,
      like_count: 0,
      liked_by_me: false,
    };
    expect(postSchema.safeParse(base).success).toBe(true);
    expect(postSchema.safeParse({ ...base, status: 'deleted' }).success).toBe(false);
  });
});

describe('checkVideo (owner limits: 30 s, 25 MB)', () => {
  it('accepts a short small video', () => {
    expect(() => checkVideo({ durationMs: 29_800, sizeBytes: 10 * 1024 * 1024 })).not.toThrow();
  });
  it('rejects long or large videos before uploading', () => {
    expect(() => checkVideo({ durationMs: 31_000, sizeBytes: 1000 })).toThrow(VideoTooLongError);
    expect(() => checkVideo({ durationMs: 10_000, sizeBytes: 26 * 1024 * 1024 })).toThrow(VideoTooLargeError);
  });
});
