-- Short-lived email challenges become an activation record when Auth consumes them.
create table public.g6_verifications (
  ticket uuid primary key default gen_random_uuid(),
  email text,
  owner uuid unique,
  created_at timestamptz not null default now(),
  check ((owner is null) <> (email is null))
);
create index g6_verifications_pending on public.g6_verifications(created_at) where owner is null;
alter table public.g6_verifications enable row level security;
revoke all on public.g6_verifications from public, anon, authenticated;
grant select,insert,delete on public.g6_verifications to service_role;
grant select,update(owner,email) on public.g6_verifications to supabase_auth_admin;
create policy auth_read_pass on public.g6_verifications for select to supabase_auth_admin using (true);
create policy auth_consume_pass on public.g6_verifications for update to supabase_auth_admin
 using(owner is null) with check(owner is not null and email is null);

-- Select this function in Auth > Hooks > Before User Created.
create function public.g6_before_signup(event jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  person jsonb := event->'user';
  provider text := person->'app_metadata'->>'provider';
  nonce text := person->'user_metadata'->>'g6_ticket';
begin
  -- OAuth users must still verify before the G6 API grants access.
  if provider in ('discord','google') then return '{}'::jsonb; end if;
  if provider='email' and nonce ~ '^[0-9a-f-]{36}$' then
    update public.g6_verifications set email=null, owner=(person->>'id')::uuid
      where ticket=nonce::uuid and email=lower(person->>'email') and owner is null
      and created_at > now()-interval '5 minutes';
    if found then return '{}'::jsonb; end if;
  end if;
  return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Please complete registration at G6.'));
end $$;
revoke all on function public.g6_before_signup(jsonb) from public, anon, authenticated;
grant execute on function public.g6_before_signup(jsonb) to supabase_auth_admin;
