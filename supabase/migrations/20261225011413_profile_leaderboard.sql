-- The API exposes only the public handle, public display name and total views.
create index g6_pages_leaderboard_idx on public.g6_pages(views desc,handle asc)
where published is not null and handle is not null and coalesce(published->>'leaderboard','true')='true'
and coalesce(published->>'showViews','true')='true';
create function public.g6_leaderboard()
returns table(handle text,name text,views bigint)
language sql stable security invoker set search_path='' as $$
 select p.handle, coalesce(nullif(p.published->>'name',''),p.handle),p.views
 from public.g6_pages p
 where p.published is not null and p.handle is not null
 and coalesce(p.published->>'leaderboard','true')='true'
 and coalesce(p.published->>'showViews','true')='true'
 order by p.views desc,p.handle asc
 limit 100;
$$;
revoke all on function public.g6_leaderboard() from public, anon, authenticated;
grant execute on function public.g6_leaderboard() to service_role;
