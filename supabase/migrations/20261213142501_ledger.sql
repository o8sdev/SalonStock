create table petal.requests(
 actor uuid references petal.profiles, request uuid, body jsonb not null,primary key(actor,request)
);
create table petal.movements(
 id uuid primary key default gen_random_uuid(),
 actor uuid not null,request uuid not null, employee text not null,
 foreign key(actor,request) references petal.requests,
 product uuid not null references petal.products,product_name text not null,sku text not null,symbol text not null,
 branch uuid not null references petal.branches, transfer_id uuid,
 delta numeric(16,4) not null check(delta<>0), after_quantity numeric(16,4) not null check(after_quantity>=0),
 kind text not null check(kind in ('receive','consume','remove','return','damaged','expired','adjust_in','adjust_out','transfer')),
 note text not null check(length(note)<=400), created_at timestamptz not null default clock_timestamp(),
 check((kind='transfer')=(transfer_id is not null)),
 check(kind not in ('remove','damaged','expired','adjust_in','adjust_out') or length(trim(note))>0)
);
create index movement_product on petal.movements(product);
create index movement_branch on petal.movements(branch,created_at desc);
create index movement_time on petal.movements(created_at desc,id);
create index movement_request on petal.movements(actor,request);
create unique index movement_legs on petal.movements(transfer_id,(delta>0)) where transfer_id is not null;
create table petal.historical_costs(
 movement uuid primary key references petal.movements, cost numeric(16,4) not null check(cost>=0),currency text not null
);
alter table petal.requests enable row level security;
alter table petal.movements enable row level security;
alter table petal.historical_costs enable row level security;
revoke all on petal.requests,petal.movements,petal.historical_costs from public,anon,authenticated;
grant select on petal.movements,petal.historical_costs,petal.audit to authenticated;
create policy movement_read on petal.movements for select to authenticated using ((select petal.can('view')) and petal.assigned(branch));
create policy cost_history on petal.historical_costs for select to authenticated using (
 (select petal.can('finance')) and exists(select from petal.movements m where m.id=movement));
create policy audit_read on petal.audit for select to authenticated using (
 (select petal.can('logs')) and (branch is null or petal.assigned(branch))
 and (action not like 'Employee %' and action not like 'Permissions %' or (select petal.can('users')) and petal.controls(record_id)));
create trigger immutable_movements before update or delete on petal.movements for each row execute function petal.immutable();
create trigger immutable_costs before update or delete on petal.historical_costs for each row execute function petal.immutable();

-- A SKU keeps its unit forever after its first posting. A used unit cannot be redefined.
create function petal.guard_unit() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_table_name='products' then
  if new.unit<>old.unit and exists(select from petal.movements where product=old.id) then
    raise exception 'A product with stock history must keep its unit. Create a new SKU.'; end if;
 elsif (new.symbol,new.name) is distinct from (old.symbol,old.name) and
   exists(select from petal.products p join petal.movements m on m.product=p.id where p.unit=old.id)
 then raise exception 'A unit with stock history cannot be redefined.'; end if;
 return new;
end $$;
create trigger product_unit before update of unit on petal.products for each row execute function petal.guard_unit();
create trigger used_unit before update of symbol,name on petal.units for each row execute function petal.guard_unit();

-- Internal routine, callable only by the owner of the transaction entry point.
create function petal.post_one(emp petal.profiles, req uuid, src uuid, dst uuid, item uuid, kind_in text, amount_in text, memo text)
returns void language plpgsql set search_path='' as $$
declare
 q numeric:=petal.amount(amount_in); p petal.products; u text; price numeric; location uuid; delta_in numeric;
 pair uuid; mid uuid; balance numeric; curr text; direction integer;
begin
 perform petal.ensure(q>0,'Enter a quantity above zero');
 perform petal.ensure(kind_in in ('receive','consume','remove','return','damaged','expired','adjust_in','adjust_out','transfer'),'Invalid movement');
 perform petal.ensure(length(memo)<=400,'Notes can contain up to 400 characters');
 if kind_in in ('adjust_in','adjust_out','remove','damaged','expired') then
   perform petal.ensure(memo ~ '[^[:space:]]','Enter a reason for this change');
 end if;
 direction:=case when kind_in in ('receive','return','adjust_in') then 1 else -1 end;
 if kind_in='transfer' then
   perform petal.ensure(petal.can('transfer') and dst is not null and dst<>src and petal.assigned(dst),'Select a different authorized destination');
   pair:=gen_random_uuid();
 else
   perform petal.ensure(dst is null and petal.can(case when direction=1 then 'add' else 'remove' end));
 end if;
 perform petal.ensure(petal.assigned(src));
 -- Canonical lock order prevents A→B and B→A cycles, including first-ever receipts.
 perform 1 from petal.branches where id in (src,dst) order by id for share;
 perform petal.ensure(exists(select from petal.branches where id=src and active) and
  (dst is null or exists(select from petal.branches where id=dst and active)),'Branch is unavailable');
 select * into p from petal.products where id=item and active for share;
 perform petal.ensure(found,'Product is unavailable');
 select symbol into strict u from petal.units where id=p.unit for share;
 select cost into strict price from petal.costs where product=item;
 select currency into curr from petal.company;
 insert into petal.balances(branch,product) select id,item from petal.branches where id in (src,dst) order by id on conflict do nothing;
 perform 1 from petal.balances where branch in (src,dst) and product=item order by branch for update;
 foreach location in array array[src,dst] loop
   exit when location is null;
   delta_in:=case when location=src then q*direction else q end;
   update petal.balances set quantity=quantity+delta_in where branch=location and product=item and quantity+delta_in>=0
    returning quantity into balance;
   perform petal.ensure(found,'Insufficient stock at this branch');
   insert into petal.movements(actor,request,employee,product,product_name,sku,symbol,branch,transfer_id,delta,after_quantity,kind,note)
    values(emp.id,req,emp.name,item,p.name,p.sku,u,location,pair,delta_in,balance,kind_in,memo) returning id into mid;
   insert into petal.historical_costs values(mid,price,curr);
   perform petal.log_event('Stock · '||replace(kind_in,'_',' '),mid,p.name,location);
 end loop;
end $$;

create function petal.post(d jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 emp petal.profiles:=petal.me(); req uuid:=(d->>'request')::uuid; src uuid:=(d->>'branch')::uuid;
 line jsonb; item uuid; memo text:=trim(coalesce(d->>'note',''));
begin
 perform petal.ensure(emp.id is not null and petal.can('view') and petal.assigned(src));
 perform petal.ensure(req is not null and pg_column_size(d)<160000,'Invalid request');
 insert into petal.requests values(emp.id,req,d) on conflict do nothing;
 if not found then
   perform petal.ensure((select body=d from petal.requests where actor=emp.id and request=req),'Request already used for another operation');
   return req;
 end if;
 if d->>'action'='import' then
  perform petal.ensure(petal.can('add') and jsonb_array_length(d->'rows') between 1 and 250,'Expected 1 to 250 receipt rows');
  perform petal.ensure((select count(distinct lower(trim(value->>'sku')))=count(*) from jsonb_array_elements(d->'rows')),'Use one line per SKU');
  for line in select value from jsonb_array_elements(d->'rows') order by lower(trim(value->>'sku')) loop
    select id into item from petal.products where lower(sku)=lower(trim(line->>'sku')) and active for share;
    perform petal.ensure(found,'Unknown or archived SKU in import');
    perform petal.post_one(emp,req,src,null,item,'receive',line->>'quantity','CSV receipt');
  end loop;
 elsif d->>'action'='movement' then
  perform petal.post_one(emp,req,src,(d->>'destination')::uuid,(d->>'product')::uuid,d->>'kind',d->>'quantity',memo);
 else raise exception 'Invalid stock action'; end if;
 return req;
end $$;
create function public.petal_post(d jsonb) returns uuid language sql security invoker set search_path='' as $$
 select petal.post(d)
$$;

-- A one-branch user may see only their own leg. RLS hides the opposite leg in the self-join.
create function public.petal_history(location uuid default null, since_date date default null, until_date date default null,
 transfers_only boolean default false, page_no integer default 1, product_id uuid default null, movement_kind text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(x),'[]') from (
 select m.id,m.product,m.product_name,m.sku,m.symbol,m.employee,m.actor,m.branch,m.created_at,m.kind,m.note,
 m.delta::text,m.after_quantity::text,m.transfer_id,other.branch as counterpart,h.cost::text,h.currency
 from petal.movements m left join petal.movements other on other.transfer_id=m.transfer_id and other.id<>m.id
 left join petal.historical_costs h on m.id=h.movement cross join petal.company c
 where (location is null or m.branch=location) and (not transfers_only or m.kind='transfer')
 and (product_id is null or m.product=product_id) and (movement_kind is null or m.kind=movement_kind)
 and (since_date is null or m.created_at>=since_date::timestamp at time zone c.timezone)
 and (until_date is null or m.created_at<(until_date+1)::timestamp at time zone c.timezone)
 order by m.created_at desc,m.id limit 51 offset (greatest(1,least(page_no,1000000))-1)*50) x
$$;
create function public.petal_activity(page_no integer default 1,location uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(x),'[]') from (
  select * from petal.audit where location is null or branch=location order by created_at desc,id limit 51
  offset (greatest(1,least(page_no,1000000))-1)*50) x
$$;
revoke execute on all functions in schema petal from public,anon;
revoke all on function petal.post_one,petal.guard_unit from authenticated;
revoke all on function public.petal_post,public.petal_history,public.petal_activity from public,anon;
grant execute on function petal.post,public.petal_post,public.petal_history,public.petal_activity to authenticated;
