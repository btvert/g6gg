create table public.g6_pages (
 owner uuid primary key references auth.users(id) on delete cascade,
 handle text unique check(handle ~ '^[a-z0-9_]{3,24}$'),
 draft jsonb not null,
 published jsonb,
 updated_at timestamptz default now() not null
);
create table public.g6_lifetime (
 owner uuid primary key references auth.users(id) on delete cascade,
 checkout_id text not null unique,
 granted_at timestamptz default now() not null
);
alter table public.g6_pages enable row level security;
alter table public.g6_lifetime enable row level security;
revoke all on public.g6_pages, public.g6_lifetime from anon, authenticated, public;
grant select,insert,update,delete on public.g6_pages, public.g6_lifetime to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('g6-media','g6-media',false,5242880,array['image/webp']);
