-- Petal owns one private namespace. Only specific invoker RPCs are exposed.
create schema petal;
revoke all on schema petal from public,anon,authenticated;
grant usage on schema petal to authenticated,service_role;
alter default privileges in schema petal revoke execute on functions from public;
create table petal.company (
  singleton boolean primary key default true check(singleton),
  name text not null check(length(trim(name)) between 1 and 80),
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  timezone text not null
);
insert into petal.company(name,currency,timezone) values ('Petal','AZN','Asia/Baku');
create type petal.staff_role as enum ('super_admin','manager','employee','viewer');
create table petal.profiles(
  id uuid primary key references auth.users(id) on delete restrict,
  name text not null check(length(trim(name)) between 1 and 80),
  email text unique not null,
  role petal.staff_role not null,
  overrides jsonb not null default '{}' check(jsonb_typeof(overrides)='object'),
  active boolean not null default true,
  valid_after timestamptz not null default '-infinity',
  created_at timestamptz not null default now()
);
create table petal.audit(
  id uuid primary key default gen_random_uuid(),
  actor uuid not null references petal.profiles,
  employee text not null,
  action text not null, record_id uuid, label text not null,
  branch uuid, created_at timestamptz not null default clock_timestamp()
);
create index audit_actor on petal.audit(actor);
create index audit_by_time on petal.audit(created_at desc);
create index audit_by_branch on petal.audit(branch,created_at desc);
alter table petal.company enable row level security;
alter table petal.profiles enable row level security;
alter table petal.audit enable row level security;
revoke all on all tables in schema petal from public,anon,authenticated;
grant select on petal.company,petal.profiles to authenticated;

-- Session existence makes sign-out and the employee cutoff effective even for an unexpired JWT.
create function petal.me() returns petal.profiles language sql stable security definer set search_path='' as $$
  select p from petal.profiles p join auth.sessions s on s.user_id=p.id
  where p.id=auth.uid() and p.active and s.id = (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id')::uuid
    and s.created_at > p.valid_after and (s.not_after is null or s.not_after > now())
$$;
create function petal.ensure(ok boolean, msg text default 'Access denied') returns void
language plpgsql set search_path='' as $$
begin if ok is not true then raise exception using message=msg, errcode='P0001'; end if; end $$;
create function petal.log_event(verb text, record_key uuid, title text, location uuid default null)
returns void language sql set search_path='' as $$
 insert into petal.audit(actor,employee,action,record_id,label,branch)
 select id,name,verb,record_key,title,location from petal.profiles where id=auth.uid()
$$;
create function petal.immutable() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'History is immutable'; end $$;
create trigger immutable_audit before update or delete on petal.audit for each row execute function petal.immutable();
create policy read_company on petal.company for select to authenticated using ((select (petal.me()).id) is not null);
create policy read_self on petal.profiles for select to authenticated using (id=(select (petal.me()).id));

-- This one-time operation has no end-user grant and requires an actual Auth user.
create function petal.initialize(owner_id uuid, full_name text) returns void
language plpgsql security definer set search_path='' as $$
begin
  lock table petal.profiles in exclusive mode;
  perform petal.ensure(not exists(select from petal.profiles),'Already initialized');
  insert into petal.profiles(id,email,name,role)
    select id,lower(email),trim(full_name),'super_admin' from auth.users where id=owner_id and email is not null;
  perform petal.ensure(found,'Account missing');
  insert into petal.audit(actor,employee,action,record_id,label) values(owner_id,full_name,'Administrator provisioned',owner_id,full_name);
end $$;
revoke execute on all functions in schema petal from public,anon,authenticated,service_role;
grant execute on function petal.me() to authenticated;
grant execute on function petal.initialize(uuid,text) to service_role;
create function public.petal_bootstrap(owner_id uuid,full_name text) returns void language sql security invoker set search_path='' as $$
 select petal.initialize(owner_id,full_name)
$$;
revoke all on function public.petal_bootstrap from public,anon,authenticated;
grant execute on function public.petal_bootstrap to service_role;
create function public.petal_context() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('me',to_jsonb(p)-'valid_after','company',to_jsonb(c)-'singleton')
 from petal.profiles p cross join petal.company c where p.id=auth.uid()
$$;
revoke all on function public.petal_context from public,anon;
grant execute on function public.petal_context to authenticated;
