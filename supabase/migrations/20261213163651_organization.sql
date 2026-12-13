create table petal.branches(
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 80),
 address text not null check(length(trim(address)) between 1 and 220), contact text not null default '' check(length(contact)<=150),
 active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index branch_name on petal.branches(lower(name));
alter table petal.audit add foreign key(branch) references petal.branches;
create table petal.memberships(
 employee uuid references petal.profiles,branch uuid references petal.branches,primary key(employee,branch)
);
create index memberships_branch on petal.memberships(branch);
alter table petal.branches enable row level security;
alter table petal.memberships enable row level security;
revoke all on petal.branches,petal.memberships from public,anon,authenticated;
grant select on petal.branches,petal.memberships to authenticated;

create function petal.permissions(r petal.staff_role,o jsonb) returns text[]
language sql immutable set search_path='' as $$
 select coalesce(array_agg(k order by k),'{}') from unnest(array[
 'view','add','remove','transfer','create','edit','archive','finance','branches','users','logs','export'
 ]) k where r='super_admin' or coalesce((o->>k)::boolean,
   case r when 'manager' then k not in ('branches','users')
          when 'employee' then k in ('view','add','remove') else k='view' end)
$$;
create function petal.can(k text) returns boolean language sql stable set search_path='' as $$
 select coalesce(p.id is not null and k=any(petal.permissions(p.role,p.overrides)),false) from petal.me() p
$$;
create function petal.assigned(b uuid) returns boolean language sql stable security definer set search_path='' as $$
 select p.id is not null and (p.role='super_admin' or exists(select from petal.memberships where employee=p.id and branch=b))
 from petal.me() p
$$;
create function petal.controls(target uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from petal.profiles t,petal.me() me where t.id=target and me.id is not null and
  (me.role='super_admin' or (petal.can('users') and t.role in ('viewer','employee')
    and not ('users'=any(petal.permissions(t.role,t.overrides))) and not ('branches'=any(petal.permissions(t.role,t.overrides)))
    and petal.permissions(t.role,t.overrides) <@ petal.permissions(me.role,me.overrides)
    and not exists (select from petal.memberships m where m.employee=t.id and not petal.assigned(m.branch)))))
$$;
create policy branch_scope on petal.branches for select to authenticated using ((select petal.can('branches')) or petal.assigned(id));
create policy member_scope on petal.memberships for select to authenticated using (employee=(select (petal.me()).id) or petal.controls(employee));
alter policy read_self on petal.profiles using (id=(select (petal.me()).id) or petal.controls(id));

create or replace function public.petal_context() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('me',to_jsonb(p)-'valid_after','company',to_jsonb(c)-'singleton',
   'permissions',petal.permissions(p.role,p.overrides),
   'branches',coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object('assigned',petal.assigned(b.id)) order by b.name) from petal.branches b),'[]'::jsonb))
 from petal.profiles p cross join petal.company c where p.id=auth.uid()
$$;
create function public.petal_team() returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(p)-'valid_after'||jsonb_build_object('branches',
 coalesce((select jsonb_agg(m.branch) from petal.memberships m where m.employee=p.id),'[]'::jsonb)) order by p.name),'[]'::jsonb)
 from petal.profiles p where (select petal.can('users'))
$$;

create function petal.organization(d jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 me petal.profiles; kind text:=d->>'action'; target uuid:=(d->>'id')::uuid; title text:=trim(d->>'name'); verb text;
 r petal.staff_role; o jsonb; locations uuid[]; existing petal.profiles; enabled boolean; mail text;
begin
 -- Serialize profile administration and the branch sets it depends on.
 perform pg_advisory_xact_lock(11021,5);
 me:=petal.me();
 perform petal.ensure(me.id is not null);
 if kind='settings' then
  perform petal.ensure(me.role='super_admin');
  perform petal.ensure(exists(select from pg_catalog.pg_timezone_names where name=d->>'timezone'),'Unknown time zone');
  update petal.company set name=title,currency=d->>'currency',timezone=d->>'timezone';
  perform petal.log_event('Company updated',null,title);
 elsif kind in ('branch','branchStatus') then
  perform petal.ensure(petal.can('branches'));
  if kind='branchStatus' then
    update petal.branches set active=(d->>'active')::boolean,updated_at=now() where id=target returning name into title;
    perform petal.ensure(found,'Branch missing');
    verb:=case when (d->>'active')::boolean then 'Branch restored' else 'Branch archived' end;
  elsif target is null then
    insert into petal.branches(name,address,contact) values(title,trim(d->>'address'),trim(d->>'contact')) returning id into target;
    if me.role<>'super_admin' then insert into petal.memberships values(me.id,target); end if;
    verb:='Branch created';
  else
    update petal.branches set name=title,address=trim(d->>'address'),contact=trim(d->>'contact'),updated_at=now() where id=target;
    perform petal.ensure(found,'Branch missing');
    verb:='Branch updated';
  end if;
  perform petal.log_event(verb,target,title,target);
 elsif kind in ('employee','invite','validateInvite') then
  perform petal.ensure(petal.can('users'));
  r:=(d->>'role')::petal.staff_role; o:=d->'overrides'; enabled:=(d->>'active')::boolean;
  perform petal.ensure(r is not null and enabled is not null and length(title) between 1 and 80 and jsonb_typeof(o)='object');
  perform petal.ensure(not exists(select from jsonb_each(o) where jsonb_typeof(value)<>'boolean' or not key=any(petal.permissions('super_admin','{}'))),'Invalid permission');
  locations:=array(select distinct value::uuid from jsonb_array_elements_text(d->'branches'));
  perform petal.ensure(r='super_admin' or cardinality(locations)>0,'Choose at least one branch');
  perform petal.ensure(not exists(select from unnest(locations) b where not petal.assigned(b) or not exists(select from petal.branches where id=b)));
  if me.role<>'super_admin' then
    perform petal.ensure(r in ('employee','viewer') and petal.permissions(r,o)<@petal.permissions(me.role,me.overrides)
     and not (petal.permissions(r,o) && array['users','branches']));
  end if;
  if kind='validateInvite' then return null; end if;
  perform petal.ensure(target<>me.id,'You cannot change your own access');
  if kind='employee' then
    perform petal.ensure(petal.controls(target));
    select * into existing from petal.profiles where id=target for update;
    update petal.profiles set name=title,role=r,overrides=o,active=enabled,
      valid_after=case when active is distinct from enabled then clock_timestamp() else valid_after end where id=target;
    verb:=case when existing.active and not enabled then 'Employee deactivated'
               when not existing.active and enabled then 'Employee reactivated' else 'Permissions updated' end;
  else
    select lower(email) into mail from auth.users where id=target and invited_at is not null and lower(email)=lower(d->>'email');
    perform petal.ensure(mail is not null,'Invitation missing');
    insert into petal.profiles(id,email,name,role,overrides) values(target,mail,title,r,o);
    verb:='Employee invited';
  end if;
  delete from petal.memberships where employee=target;
  if r<>'super_admin' then insert into petal.memberships select target,b from unnest(locations) b; end if;
  perform petal.log_event(verb,target,title||' · '||replace(r::text,'_',' '));
 else raise exception 'Unknown operation'; end if;
 return target;
end $$;
create function public.petal_organization(d jsonb) returns uuid language sql security invoker set search_path='' as $$
 select petal.organization(d)
$$;
revoke execute on all functions in schema petal from public,anon;
revoke all on function public.petal_organization,public.petal_team from public,anon;
grant execute on function petal.permissions,petal.can,petal.assigned,petal.controls,petal.organization,public.petal_organization,public.petal_team to authenticated;
