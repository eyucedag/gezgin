-- Gezgin — Explore feed also shows my own posts (owner request 2026-12-02).
-- Mine: published and pending (pending = video waiting for review, shown to me with its note).
create or replace function public.following_feed(p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p
    where (p_before is null or p.created_at < p_before)
      and (
        (p.author_id = auth.uid() and p.status in ('published', 'pending'))
        or (p.status = 'published' and exists (
              select 1 from public.follows f where f.followee_id = p.author_id and f.follower_id = auth.uid() and f.status = 'accepted'))
      )
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;
