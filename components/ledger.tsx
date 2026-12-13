'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import {ArrowRightLeft,Plus,ChevronLeft,ChevronRight} from 'lucide-react'
import {dateTime,qty,sections,available,movePermission,kinds,reasonRequired,type Filter,type Context,type Catalog,type Balance,type Kind,type Movement,type EventRow,type Section} from '@/lib/model'
import {FormDialog,Field,Heading,Picker,Empty} from './common'
import {Button} from './ui/button'

type Props={ctx:Context;catalog:Catalog;balances:Balance[];productId?:string;branchId?:string;transfer?:boolean}
export function MovementDialog({ctx,catalog,balances,productId,branchId,transfer=false}:Props){
 const options=(Object.keys(kinds) as Kind[]).filter(k=>ctx.permissions.includes(movePermission(k))&&(!transfer||k==='transfer'))
 const [kind,pick]=useState<Kind>(options[0])
 const locations=available(ctx),products=catalog.products.filter(p=>p.active)
 const [src,source]=useState(branchId|| (locations.length===1?locations[0].id:'')),[dst,destination]=useState(''),[item,select]=useState(productId||'')
 const branch=productId?branchId!:src
 const product=products.find(p=>p.id===item)
 const symbol=catalog.units.find(u=>u.id===product?.unit)?.symbol
 const balance=balances.find(b=>b.product===item&&b.branch===branch)
 if(!options.length||!ctx.permissions.includes('view'))return null
 const pair=kind==='transfer',reason=reasonRequired(kind)
 const missing=!products.length?'Create an active product first.':!locations.length?'You need an active branch.':pair&&locations.length<2?'You need access to two active branches for transfers.':''
 const title=transfer?'New transfer':'Record movement'
 return <FormDialog onStart={()=>{pick(options[0]);source(branchId||(locations.length===1?locations[0].id:''));destination('');select(productId||'')}} disabled={!!missing} title={title} action="movement" submit={pair?'Transfer stock':'Record movement'} trigger={productId?<Button size="sm" variant="outline" aria-label={'Move '+product?.name}>Adjust</Button>:<Button>{transfer?<ArrowRightLeft/>:<Plus/>}{title}</Button>}
 prepare={f=>({branch,destination:pair?dst:undefined,kind,quantity:f.get('quantity'),product:item,note:f.get('note')})}>
 {!transfer&&<label>Movement type<select value={kind} onChange={e=>pick(e.target.value as Kind)}>{options.map(k=><option key={k} value={k}>{kinds[k]}</option>)}</select></label>}
 {missing?<div className="notice">{missing}</div>:<>
 <Field label={pair?'Source branch':'Branch'}>{productId?<p className="muted">{locations.find(b=>b.id===branch)?.name}</p>:<Picker label="Branch" value={branch} onChange={v=>{source(v);if(dst===v)destination('')}} items={locations}/>}</Field>
 {pair&&<Field label="Destination branch"><Picker label="Destination branch" value={dst} onChange={destination} items={locations.filter(b=>b.id!==branch)}/></Field>}
 <Field label="Product">{productId?<p className="muted">{product?.name} · {product?.sku}</p>:<Picker label="Product" value={item} onChange={select} items={products.map(p=>({id:p.id,name:[p.name,p.sku,p.barcode].filter(Boolean).join(' · ')}))}/>}</Field>
 <label>Quantity {symbol&&'('+symbol+')'}<input inputMode="decimal" placeholder="0" required name="quantity" pattern="[0-9]{1,12}([.][0-9]{1,4})?"/></label>
 {balance&&<p className="muted -mt-3">{qty(balance.quantity)} {symbol} available at {locations.find(b=>b.id===branch)?.name}</p>}
 <label>{reason?'Reason (required)':'Notes (optional)'}<textarea name="note" rows={2} required={reason} maxLength={400}/></label>
 </>}
 </FormDialog>
}
export function LogFilters({ctx,filters,page,catalog}:{ctx:Context;filters:Filter;page:Section;catalog?:Catalog}){
 const [branch,location]=useState(filters.branch||''),[product,select]=useState(filters.product||'')
 const history=page==='movements'||page==='transfers'
 return <form className="filters" action={'/'+page}>
 <Picker label="Filter branch" name="branch" value={branch} onChange={location} items={page==='dashboard'?available(ctx):ctx.branches.filter(b=>b.assigned)} all="All branches"/>
 {history&&catalog&&<Picker label="Filter product" name="product" value={product} onChange={select} items={catalog.products.map(p=>({id:p.id,name:p.name+' · '+p.sku}))} all="All products"/>}
 {page==='movements'&&<select name="kind" defaultValue={filters.kind} aria-label="Movement type"><option value="">All types</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>}
 {page!=='activity'&&<><label className="date">From<input type="date" name="start" defaultValue={filters.start}/></label><label className="date">To<input type="date" name="end" defaultValue={filters.end}/></label></>}
 <Button variant="outline">Apply</Button></form>
}
export function Ledger({ctx,entries,page,filters,catalog,balances}:{ctx:Context;entries:(Movement|EventRow)[];page:Section;filters:Filter;catalog?:Catalog;balances:Balance[]}){
 const router=useRouter(),n=Number(filters.page||1)
 const branch=(id:string|null)=>ctx.branches.find(b=>b.id===id)?.name||'Company'
 function go(p:number){const params=new URLSearchParams(window.location.search);params.set('page',String(p));router.push('/'+page+'?'+params)}
 return <><Heading title={sections[page]} subtitle={page==='activity'?'Changes to stock, access and company records':page==='transfers'?'Each transfer has a dispatch and a receipt with one reference':'Every stock change, recorded by employee'}>
 {catalog&&<MovementDialog ctx={ctx} catalog={catalog} balances={balances} transfer={page==='transfers'}/>}</Heading>
 <section className="panel"><LogFilters ctx={ctx} page={page} filters={filters} catalog={catalog}/>
 {filters.start&&filters.end&&filters.start>filters.end?<p className="problem">The end date must be on or after the start date.</p>:!entries.length?<Empty>No records for these filters.</Empty>:
 <div className="table-wrap"><table><thead><tr>{(page==='activity'?['Action','Record','Branch','Employee','Time']:['Product','Movement','Branch','Change','Balance',...(ctx.permissions.includes('finance')?['Unit cost']:[]),'Employee','Time','Note']).map(k=><th key={k}>{k}</th>)}</tr></thead>
 <tbody>{entries.slice(0,50).map(e=>'action' in e?<tr key={e.id}><td>{e.action}</td><td data-col="Record" className="wrap">{e.label}</td><td data-col="Branch">{branch(e.branch)}</td><td data-col="Employee">{e.employee}</td><td data-col="Time">{dateTime(ctx,e.created_at)}</td></tr>:
 <tr key={e.id}><td><strong>{e.product_name}</strong><div className="muted">{e.sku}</div></td><td data-col="Movement"><div>{kinds[e.kind]} {e.transfer_id&&(Number(e.delta)>0?'in':'out')}{e.transfer_id&&<div className="muted" title={e.transfer_id}>#{e.transfer_id.slice(0,8)}</div>}</div></td>
 <td data-col="Branch"><div>{branch(e.branch)}{e.counterpart&&<div className="muted">{Number(e.delta)>0?'From ':'To '}{branch(e.counterpart)}</div>}</div></td>
 <td data-col="Change"><b className={Number(e.delta)>0?'text-primary':'text-destructive'}>{Number(e.delta)>0?'+':''}{qty(e.delta)} {e.symbol}</b></td>
 <td data-col="Balance">{qty(e.after_quantity)}</td>
 {ctx.permissions.includes('finance')&&<td data-col="Unit cost">{e.cost&&qty(e.cost)} {e.currency}</td>}
 <td data-col="Employee">{e.employee}</td><td data-col="Time">{dateTime(ctx,e.created_at)}</td><td data-col="Note" className="wrap">{e.note||'—'}</td></tr>)}</tbody></table></div>}
 <div className="spread pager"><Button variant="outline" size="sm" disabled={n===1} onClick={()=>go(n-1)}><ChevronLeft/>Previous</Button>Page {n}<Button variant="outline" size="sm" disabled={entries.length<=50} onClick={()=>go(n+1)}>Next<ChevronRight/></Button></div></section></>
}
