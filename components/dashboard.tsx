'use client'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {Popover} from 'radix-ui'
import {Bar,BarChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts'
import {ArrowDownLeft,ArrowUpRight,ArrowRight,CalendarDays,ChevronDown,Package,Store,TriangleAlert,CircleOff,Wallet, type LucideIcon} from 'lucide-react'
import {available,money,qty,kinds,dateTime,type Catalog,type Context,type Balance,type Filter,type Movement} from '@/lib/model'
import {MovementDialog} from './ledger'
import {Button} from './ui/button'
import {Picker,Empty,Heading} from './common'

type Summary={
 total:string|null;products:number;low:number;out:number
 branches:{id:string;name:string;value:string|null;stocked:number}[]
 frequent:{name:string;product:string;uses:number;quantity:string;symbol:string}[]
 alerts:{branch:string;branch_name:string;name:string;product:string;q:string;symbol:string;minimum:string}[]
 recent:Pick<Movement,'id'|'branch'|'product_name'|'employee'|'kind'|'created_at'|'delta'|'symbol'>[]
}
function Metric({icon:Icon,label,value,color='',href}:{icon:LucideIcon;label:string;value:string|number;color?:string;href:string}){
 return <Link className={'metric panel '+color} href={href}><div className="metric-label"><span><Icon size={17} strokeWidth={1.8}/></span>{label}</div>
 <strong>{value}</strong>{color==='featured'&&<svg width="130" height="140" viewBox="0 0 130 140" aria-hidden="true">{Array.from({length:10},(_,i)=><path key={i} d={`M 108 178 Q ${-20+i*10} 50 140 ${-10+i*9} Q 152 ${50+i*5} 108 178`} fill="none" stroke="#9abc9d" strokeWidth=".8" opacity=".55"/>)}</svg>}</Link>
}
function CardHead({title,href,detail}:{title:string;href?:string;detail?:string}){
 return <div className="spread mb-4"><h2>{title}</h2>{href?<Link className="more" href={href}>View all <ArrowRight size={14}/></Link>:<span className="muted">{detail}</span>}</div>
}
export function Dashboard({ctx,summary:s,filters:f,catalog,balances}:{ctx:Context;summary:Summary;filters:Filter;catalog:Catalog;balances:Balance[]}){
 const router=useRouter()
 const financial=s.total!==null
 const cur=ctx.company.currency
 const data=s.branches.map(b=>({name:b.name,value:financial?Number(b.value):b.stocked}))
 const period=f.start||f.end?[f.start||'Start',f.end||'Today'].join(' – '):'All dates'
 const params=(b:string)=>new URLSearchParams({branch:b,start:f.start||'',end:f.end||''}).toString()
 const inventory='/inventory?branch='+(f.branch||'')
 const movements='/movements?'+params(f.branch||'')
 const greeting=new Intl.DateTimeFormat('en-GB',{timeZone:ctx.company.timezone,weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())
 return <>
 <Heading title="Dashboard" subtitle={greeting}>
 <div className="location"><Picker label="Branch" items={available(ctx)} all="All branches" value={f.branch||''} onChange={b=>router.push('/dashboard?'+params(b))}/></div>
 <Popover.Root><Popover.Trigger asChild><Button variant="outline" className="period"><CalendarDays/>{period}<ChevronDown/></Button></Popover.Trigger>
 <Popover.Portal><Popover.Content sideOffset={8} className="options period-form" align="end"><form className="grid gap-4" action="/dashboard">
 <strong>Activity dates</strong><p className="muted">Applies to consumption and recent movements. Stock is current.</p>
 <input type="hidden" name="branch" value={f.branch||''}/><label>From<input name="start" type="date" defaultValue={f.start}/></label><label>To<input name="end" type="date" defaultValue={f.end}/></label>
 <div className="spread"><Link href={'/dashboard?branch='+(f.branch||'')}>Clear dates</Link><Button>Apply dates</Button></div>
 </form></Popover.Content></Popover.Portal></Popover.Root>
 <MovementDialog key={f.branch} ctx={ctx} catalog={catalog} balances={balances} branchId={f.branch}/>
 </Heading>
 {f.start&&f.end&&f.start>f.end&&<p className="problem mb-4">The end date must be on or after the start date.</p>}
 <div className={'metrics '+(!financial?'no-value':'')}>
 {financial&&<Metric icon={Wallet} label="Inventory value" value={money(s.total!,cur)} color="featured" href={inventory}/>}
 <Metric icon={Package} label="Products" value={s.products} href="/products?status=active"/>
 <Metric icon={Store} label="Branches" value={s.branches.length} href="/branches"/>
 <Metric icon={TriangleAlert} label="Low stock" value={s.low} color="warning" href={inventory+'&status=Low+stock'}/>
 <Metric icon={CircleOff} label="Out of stock" value={s.out} color="alert" href={inventory+'&status=Out+of+stock'}/>
 </div>
 <div className="dashboard-grid">
 <section className="panel sheet"><CardHead title={financial?'Inventory value by branch':'Products in stock by branch'} detail={financial?cur:'SKUs'}/>
 {data.length?<><div className="chart"><ResponsiveContainer width="100%" height="100%" minWidth={1}>
 <BarChart data={data} margin={{left:-10,right:4,top:10,bottom:0}} accessibilityLayer>
 <CartesianGrid vertical={false} stroke="#e6ebe6" strokeDasharray="4 4"/>
 <XAxis dataKey="name" axisLine={false} tickLine={false} tickMargin={10} fontSize={12} stroke="#66766d" tickFormatter={v=>String(v).length>14?String(v).slice(0,12)+'…':v}/>
 <YAxis width={58} axisLine={false} tickLine={false} stroke="#66766d" fontSize={12} tickFormatter={v=>new Intl.NumberFormat('en',{notation:'compact'}).format(v)}/>
 <Tooltip cursor={{fill:'#f5f8f4'}} contentStyle={{borderRadius:10,borderColor:'#dfe8e0'}} formatter={v=>[financial?money(String(v),cur):String(v),financial?'Value':'SKUs']}/>
 <Bar dataKey="value" fill="#729a82" maxBarSize={62} radius={[7,7,0,0]} isAnimationActive={false}/>
 </BarChart></ResponsiveContainer></div>
 <details className="values"><summary>Exact branch totals</summary>{s.branches.map(b=><div key={b.id} className="spread py-1">{b.name}<strong>{b.value?money(b.value,cur):b.stocked}</strong></div>)}</details></>:<Empty>No active branches in this view.</Empty>}</section>
 <section className="panel sheet"><CardHead title="Most consumed" detail="By frequency"/>
 {s.frequent.map((r,i)=><div className="rank" key={r.product}><span>{i+1}</span><div className="grow min-w-0"><strong>{r.name}</strong><div className="bar"><div style={{width:100*r.uses/s.frequent[0].uses+'%'}}/></div></div><div className="text-right"><strong>{r.uses} {r.uses===1?'use':'uses'}</strong><small>{qty(r.quantity)} {r.symbol}</small></div></div>)}
 {!s.frequent.length&&<Empty>No consumption recorded in this period.</Empty>}</section>
 <section className="panel sheet"><CardHead title="Recent movements" href={movements}/>
 {s.recent.map(m=><div className="summary-line" key={m.id}><span className={Number(m.delta)>0?'tile':'tile debit'}>{Number(m.delta)>0?<ArrowDownLeft size={17}/>:<ArrowUpRight size={17}/>}</span><div className="grow min-w-0"><strong>{m.product_name}</strong><small>{kinds[m.kind]} · {ctx.branches.find(b=>b.id===m.branch)?.name}</small></div>
 <div className="text-right shrink-0"><strong className={Number(m.delta)>0?'text-primary':''}>{Number(m.delta)>0?'+':''}{qty(m.delta)} {m.symbol}</strong><small title={dateTime(ctx,m.created_at)}>{dateTime(ctx,m.created_at).replace(/ \d{4},?/,'')}</small></div></div>)}
 {!s.recent.length&&<Empty>No movements in this period.</Empty>}</section>
 <section className="panel sheet"><CardHead title="Stock alerts" href={inventory+'&status=Attention'}/>
 {s.alerts.map(r=><div className="summary-line" key={r.branch+r.product}><div className="grow min-w-0"><strong>{r.name}</strong><small>{r.branch_name} · Min. {qty(r.minimum)} {r.symbol}</small></div><span className={Number(r.q)>0?'badge gold':'badge red'}>{Number(r.q)>0?qty(r.q)+' '+r.symbol+' left':'Out of stock'}</span></div>)}
 {!s.alerts.length&&<Empty>No low or empty balances.</Empty>}</section>
 </div></>
}
