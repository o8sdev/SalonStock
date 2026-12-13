create table petal.categories(
 id uuid primary key default gen_random_uuid(),name text not null check(length(trim(name)) between 1 and 80),active boolean not null default true
);
create unique index category_name on petal.categories(lower(name));
create table petal.units(
 id uuid primary key default gen_random_uuid(),name text not null check(length(trim(name)) between 1 and 80),
 symbol text not null check(length(trim(symbol)) between 1 and 12),active boolean not null default true
);
create unique index unit_symbol on petal.units(lower(symbol));
insert into petal.units(name,symbol) values ('Piece','pc'),('Millilitre','ml'),('Gram','g'),('Litre','L'),('Kilogram','kg');
create table petal.products(
 id uuid primary key default gen_random_uuid(),name text not null check(length(trim(name)) between 1 and 100),
 sku text not null check(length(trim(sku)) between 1 and 64),barcode text check(length(barcode)<=64),
 brand text not null check(length(brand)<=80),description text not null check(length(description)<=600),
 category uuid not null references petal.categories,unit uuid not null references petal.units,
 minimum numeric(16,4) not null check(minimum>=0 and minimum<'Infinity'), active boolean not null default true,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create unique index product_sku on petal.products(lower(sku));
create index product_category on petal.products(category);
create index product_unit on petal.products(unit);
create table petal.costs(
 product uuid primary key references petal.products, cost numeric(16,4) not null check(cost>=0 and cost<'Infinity')
);
create table petal.photos(
 product uuid primary key references petal.products, image text not null check(length(image)<=550000 and image ~ '^/9j/[A-Za-z0-9+/=]+$')
);
create table petal.balances(
 branch uuid references petal.branches, product uuid references petal.products,
 quantity numeric(16,4) not null default 0 check(quantity>=0 and quantity<'Infinity'),primary key(branch,product)
);
create index balance_product on petal.balances(product);
create table petal.thresholds(
 branch uuid references petal.branches,product uuid references petal.products,
 minimum numeric(16,4) not null check(minimum>=0 and minimum<'Infinity'),primary key(branch,product)
);
create index threshold_product on petal.thresholds(product);
do $$
declare t text;
begin
 foreach t in array array['categories','units','products','photos','costs','balances','thresholds'] loop
  execute format('alter table petal.%I enable row level security',t);
  execute format('revoke all on petal.%I from public, anon, authenticated',t);
  execute format('grant select on petal.%I to authenticated',t);
 end loop;
end $$;
create policy categories_read on petal.categories for select to authenticated using ((select petal.can('view')));
create policy units_read on petal.units for select to authenticated using ((select petal.can('view')));
create policy products_read on petal.products for select to authenticated using ((select petal.can('view')));
create policy photos_read on petal.photos for select to authenticated using ((select petal.can('view')));
create policy financial_read on petal.costs for select to authenticated using ((select petal.can('view') and petal.can('finance')));
create policy balance_read on petal.balances for select to authenticated using ((select petal.can('view')) and petal.assigned(branch));
create policy threshold_read on petal.thresholds for select to authenticated using ((select petal.can('view')) and petal.assigned(branch));

create function petal.amount(v text) returns numeric language plpgsql immutable set search_path='' as $$
begin
 perform petal.ensure(v ~ '^[0-9]{1,12}([.][0-9]{1,4})?$','Use a non-negative number with at most four decimals');
 return v::numeric;
end $$;

create function petal.catalog_write(d jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 kind text:=d->>'action'; target uuid:=(d->>'id')::uuid; title text:=trim(d->>'name'); verb text;
 loc uuid:=(d->>'branch')::uuid; cat uuid:=(d->>'category')::uuid; u uuid:=(d->>'unit')::uuid;
 enabled boolean:=(d->>'active')::boolean; created boolean:=target is null;
begin
 perform petal.ensure(petal.can('view'));
 if kind='threshold' then
  perform petal.ensure(petal.can('edit') and petal.assigned(loc));
  perform 1 from petal.branches where id=loc and active for share;
  perform petal.ensure(found,'Branch unavailable');
  select name into title from petal.products where id=target and active for share;
  perform petal.ensure(found,'Product unavailable');
  if d->>'minimum'='' then delete from petal.thresholds where branch=loc and product=target;
  else insert into petal.thresholds values(loc,target,petal.amount(d->>'minimum'))
    on conflict(branch,product) do update set minimum=excluded.minimum;
  end if;
  perform petal.log_event('Minimum updated',target,title,loc);
  return target;
 end if;
 if kind in ('productStatus','unitStatus','categoryStatus') then
  perform petal.ensure(petal.can('archive'));
  if kind='productStatus' then
   update petal.products set active=enabled,updated_at=now() where id=target returning name into title;
  elsif kind='unitStatus' then update petal.units set active=enabled where id=target returning name into title;
  else update petal.categories set active=enabled where id=target returning name into title; end if;
  perform petal.ensure(found,'Record missing');
  verb:=initcap(replace(kind,'Status',''))||case when enabled then ' restored' else ' archived' end;
 else
  perform petal.ensure(petal.can(case when created then 'create' else 'edit' end));
  verb:=initcap(kind)||case when created then ' created' else ' updated' end;
  if kind='category' then
   if created then insert into petal.categories(name) values(title) returning id into target;
   else update petal.categories set name=title where id=target; end if;
  elsif kind='unit' then
   if created then insert into petal.units(name,symbol) values(title,trim(d->>'symbol')) returning id into target;
   else update petal.units set name=title,symbol=trim(d->>'symbol') where id=target; end if;
  elsif kind='product' then
   perform 1 from petal.categories where id=cat and (active or exists(select from petal.products where id=target and category=cat)) for share;
   perform petal.ensure(found,'Select a category');
   perform 1 from petal.units where id=u and (active or exists(select from petal.products where id=target and unit=u)) for share;
   perform petal.ensure(found,'Select a unit');
   if created then
    insert into petal.products(name,sku,barcode,brand,category,unit,minimum,description)
    values(title,trim(d->>'sku'),trim(d->>'barcode'),trim(d->>'brand'),cat,u,petal.amount(d->>'minimum'),trim(d->>'description')) returning id into target;
   else
    update petal.products set name=title,sku=trim(d->>'sku'),barcode=trim(d->>'barcode'),brand=trim(d->>'brand'),
     category=cat,unit=u,minimum=petal.amount(d->>'minimum'),description=trim(d->>'description'),updated_at=clock_timestamp() where id=target;
    perform petal.ensure(found,'Product missing');
   end if;
   if d->>'cost' is not null then
    perform petal.ensure(petal.can('finance'));
    insert into petal.costs values(target,petal.amount(d->>'cost')) on conflict(product) do update set cost=excluded.cost;
   elsif created then insert into petal.costs values(target,0); end if;
   if d->>'image'='' then delete from petal.photos where product=target;
   elsif d->>'image' is not null then insert into petal.photos values(target,d->>'image') on conflict(product) do update set image=excluded.image; end if;
  else raise exception 'Unknown operation'; end if;
  perform petal.ensure(found,'Record missing');
 end if;
 perform petal.log_event(verb,target,title);
 return target;
end $$;
create function public.petal_catalog_write(d jsonb) returns uuid language sql security invoker set search_path='' as $$
 select petal.catalog_write(d)
$$;
create function public.petal_catalog() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'categories',coalesce((select jsonb_agg(c order by name) from petal.categories c),'[]'),
 'units',coalesce((select jsonb_agg(u order by name) from petal.units u),'[]'),
 'products',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('cost',c.cost::text,'minimum',p.minimum::text,
 'photo',exists(select from petal.photos where product=p.id)) order by p.name,p.id)
 from petal.products p left join petal.costs c on c.product=p.id),'[]'))
 where petal.can('view')
$$;
create function public.petal_image(product_id uuid) returns text language sql stable security invoker set search_path='' as $$
 select image from petal.photos where product=product_id
$$;
create function public.petal_inventory(for_export boolean default false) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('product',p.id,'branch',b.id,'quantity',coalesce(s.quantity,0)::text,
 'minimum',coalesce(t.minimum,p.minimum)::text,'custom',t.minimum is not null,
 'value',(coalesce(s.quantity,0)*c.cost)::text) order by p.name,b.name,p.id),'[]')
 from petal.branches b cross join petal.products p
 left join petal.balances s on s.branch=b.id and s.product=p.id
 left join petal.thresholds t on t.branch=b.id and t.product=p.id
 left join petal.costs c on c.product=p.id
 where b.active and p.active and petal.assigned(b.id) and (not for_export or (select petal.can('export')))
$$;
revoke execute on all functions in schema petal from public,anon;
revoke all on function public.petal_catalog_write,public.petal_catalog,public.petal_image,public.petal_inventory from public,anon;
grant execute on function petal.catalog_write,public.petal_catalog_write,public.petal_catalog,public.petal_image,public.petal_inventory to authenticated;
