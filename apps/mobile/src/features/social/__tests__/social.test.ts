import { profileViewSchema } from '../api';

jest.mock('../../../lib/supabase', () => ({ requireSupabase: jest.fn() }));

const base = {
  id: '00000000-0000-4000-8000-00000000000b',
  username: 'bora',
  display_name: 'Bora İ.',
  bio: '',
  avatar_path: null,
  cover_path: null,
  accent: 'forest',
  is_private: true,
  can_see: false,
  city: null,
  age: null,
  online: null,
  last_seen_at: null,
  travel_styles: null,
  languages: null,
  interests: null,
  created_at: '2026-12-01T10:00:00Z',
  follower_count: 2,
  following_count: 1,
  follow_status: null,
  follows_me: false,
  is_me: false,
  blocked_by_me: false,
};

describe('profileViewSchema', () => {
  it('accepts a private profile with hidden details', () => {
    expect(profileViewSchema.parse(base).can_see).toBe(false);
  });
  it('rejects unexpected follow states (server data is validated)', () => {
    expect(profileViewSchema.safeParse({ ...base, follow_status: 'blocked' }).success).toBe(false);
  });
});
