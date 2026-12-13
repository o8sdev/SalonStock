-- Keep stale forms from restoring a deactivated account or undoing a role change.
alter table petal.profiles add column revision integer not null default 1;
create function petal.next_revision() returns trigger language plpgsql set search_path='' as $$
begin
 new.revision:=old.revision+1;
 return new;
end $$;
create trigger revision before update on petal.profiles for each row execute function petal.next_revision();

-- A write either completes before access is revoked or checks the new permissions.
-- Shared locks still allow independent stock requests to race on their own rows.
create function petal.ordered_write(operation text,d jsonb) returns uuid language plpgsql
security definer set search_path='' as $$
begin
 if operation='organization' then
   perform pg_advisory_xact_lock(11021,5);
   perform petal.ensure((petal.me()).id is not null);
   if d->>'action'='employee' then
     perform petal.ensure(petal.can('users') and petal.controls((d->>'id')::uuid));
     perform petal.ensure((select revision=(d->>'revision')::integer from petal.profiles where id=(d->>'id')::uuid),'Employee changed');
   end if;
   return petal.organization(d);
 end if;
 perform pg_advisory_xact_lock_shared(11021,5);
 perform petal.ensure((petal.me()).id is not null);
 if operation='post' then return petal.post(d); end if;
 if operation='catalog' then return petal.catalog_write(d); end if;
 raise exception 'Unknown operation';
end $$;
revoke all on function petal.organization,petal.post,petal.catalog_write,petal.ordered_write,petal.next_revision from public,anon,authenticated;
grant execute on function petal.ordered_write to authenticated;

create or replace function public.petal_organization(d jsonb) returns uuid language sql security invoker set search_path='' as $$
 select petal.ordered_write('organization',d)
$$;
create or replace function public.petal_post(d jsonb) returns uuid language sql security invoker set search_path='' as $$
 select petal.ordered_write('post',d)
$$;
create or replace function public.petal_catalog_write(d jsonb) returns uuid language sql security invoker set search_path='' as $$
 select petal.ordered_write('catalog',d)
$$;
