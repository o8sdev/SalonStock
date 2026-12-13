-- Current balances are independent of the period. Dates describe activity in company-local time.
create function public.petal_dashboard(location uuid default null, since_date date default null, until_date date default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 with selected as materialized (
   select b.id,b.name from petal.branches b where b.active and petal.assigned(b.id) and (location is null or b.id=location)
 ), stock as materialized (
   select s.id branch,s.name branch_name,p.id product,p.name,p.sku,u.symbol,coalesce(b.quantity,0) q,
    coalesce(t.minimum,p.minimum) minimum,coalesce(b.quantity,0)*c.cost value
   from selected s cross join petal.products p join petal.units u on p.unit=u.id
    left join petal.balances b on b.branch=s.id and b.product=p.id
    left join petal.thresholds t on t.branch=s.id and t.product=p.id
    left join petal.costs c on c.product=p.id where p.active
 ), consumption as (
   select m.product,p.name,m.symbol,count(*) uses,sum(-m.delta)::text quantity
   from petal.movements m join selected s on m.branch=s.id join petal.products p on p.id=m.product cross join petal.company c
   where m.kind='consume' and (since_date is null or m.created_at>=since_date::timestamp at time zone c.timezone)
     and (until_date is null or m.created_at<(until_date+1)::timestamp at time zone c.timezone)
   group by m.product,p.name,m.symbol order by count(*) desc,p.name limit 5
 ), per_branch as (
   select s.id,s.name,case when (select petal.can('finance')) then coalesce(sum(x.value),0)::text end value,
    count(x.product) filter(where x.q>0) stocked from selected s left join stock x on s.id=x.branch
   group by s.id,s.name order by s.name
 )
 select jsonb_build_object(
 'total',case when petal.can('finance') then (select coalesce(sum(value),0)::text from stock) end,
 'products',(select count(*) from petal.products where active),
 'branches',coalesce((select jsonb_agg(p) from per_branch p),'[]'),
 'low',(select count(*) from stock where q>0 and q<=minimum),
 'out',(select count(*) from stock where q=0),
 'alerts',coalesce((select jsonb_agg(a) from (
    select product,name,sku,branch,branch_name,symbol,q::text,minimum::text from stock where q<=minimum
    order by stock.q,name,branch_name limit 6) a),'[]'),
 'frequent',coalesce((select jsonb_agg(f) from consumption f),'[]'),
 'recent',coalesce((select jsonb_agg(r) from (
   select m.id,m.kind,m.product_name,m.branch,m.employee,m.created_at,m.delta::text,m.symbol
   from petal.movements m join selected s on s.id=m.branch cross join petal.company c
   where (since_date is null or m.created_at>=since_date::timestamp at time zone c.timezone)
   and (until_date is null or m.created_at<(until_date+1)::timestamp at time zone c.timezone)
   order by m.created_at desc,m.id limit 6) r),'[]'))
 where petal.can('view')
$$;
revoke all on function public.petal_dashboard from public,anon;
grant execute on function public.petal_dashboard to authenticated;
