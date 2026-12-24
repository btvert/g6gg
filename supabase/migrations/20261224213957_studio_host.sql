alter table public.g6_pages add column uid bigint generated always as identity unique,
 add column views bigint not null default 0;

create table public.g6_hosts (
 owner uuid primary key references auth.users(id) on delete cascade,
 checkout_id text unique not null,
 domain text unique,
 challenge uuid not null default gen_random_uuid(),
 granted_at timestamptz not null default now()
);
create table public.g6_shares (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references public.g6_hosts(owner) on delete cascade,
 title text not null check(char_length(title) between 1 and 100),
 paste text check(char_length(paste) between 1 and 50000),
 bytes integer not null check(bytes>0),
 views bigint not null default 0,
 created_at timestamptz not null default now()
);
create index g6_shares_owner on public.g6_shares(owner,created_at desc);
alter table public.g6_hosts enable row level security;
alter table public.g6_shares enable row level security;
revoke all on public.g6_hosts, public.g6_shares from public, anon, authenticated;
grant select,insert,update,delete on public.g6_hosts, public.g6_shares to service_role;
grant usage,select on sequence public.g6_pages_uid_seq to service_role;

create function public.g6_visit(page_owner uuid default null, share_id uuid default null)
returns bigint language plpgsql security invoker set search_path='' as $$
declare total bigint;
begin
 if page_owner is not null then
  update public.g6_pages set views=views+1 where owner=page_owner and published is not null returning views into total;
 else
  update public.g6_shares set views=views+1 where id=share_id returning views into total;
 end if;
 return total;
end $$;
revoke all on function public.g6_visit(uuid,uuid) from public, anon, authenticated;
grant execute on function public.g6_visit(uuid,uuid) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('g6-audio','g6-audio',false,20971520,array['audio/mpeg']);
