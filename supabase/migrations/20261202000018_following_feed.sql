-- Gezgin — Explore: posts from the people I follow (owner request 2026-12-02), newest first, paged.
-- Same visibility rules as profiles (private profiles only for accepted followers, blocks, hidden / pending posts).
create or replace function public.following_feed(p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p
    join public.follows f on f.followee_id = p.author_id and f.follower_id = auth.uid() and f.status = 'accepted'
    where p.status = 'published' and (p_before is null or p.created_at < p_before)
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;
revoke all on function public.following_feed(timestamptz, integer) from public, anon;
grant execute on function public.following_feed(timestamptz, integer) to authenticated;
