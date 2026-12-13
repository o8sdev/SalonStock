'use client'
import {useState} from 'react'
import {ImportDialog} from "./import"
import {Download,Plus,Pencil,Archive,ArchiveRestore,SlidersHorizontal,ArrowDownAZ,ArrowUpAZ} from 'lucide-react'
import {available,qty,money,status,sections,type Catalog,type Balance,type Context,type Group,type Product,type Section} from '@/lib/model'
import {Heading,Picker,Field,FormDialog,Status,inputError} from './common'
import {MovementDialog} from './ledger'
import {Grid,ProductName,SearchBox} from './table'
import {Button} from './ui/button'

function GroupEditor({unit,g}:{unit:boolean;g?:Group}){
 const label=unit?'unit':'category'
 return <FormDialog action={label} defaults={{id:g?.id}} title={(g?'Edit ':'Add ')+label} submit={g?'Save changes':'Create '+label}
 trigger={g?<Button variant="outline" size="sm"><Pencil/>Edit</Button>:<Button><Plus/>Add {label}</Button>}>
 <label>Name<input required name="name" defaultValue={g?.name} maxLength={80}/></label>
 {unit&&<label>Symbol<input required name="symbol" defaultValue={g&&'symbol' in g?String(g.symbol):''} maxLength={12} placeholder="e.g. ml"/></label>}</FormDialog>
}
function Toggle({type,item}:{type:string;item:Group}){
 const verb=item.active?'Archive':'Restore'
 return <FormDialog action={type+'Status'} defaults={{id:item.id,active:!item.active}} title={verb+' '+type} danger={item.active} submit={verb}
 trigger={<Button variant="ghost" size="icon-sm" title={verb+' '+item.name} aria-label={verb+' '+item.name}>{item.active?<Archive/>:<ArchiveRestore/>}</Button>}>
 <p>{verb} <strong>{item.name}</strong>? {item.active?'It will be hidden from active selections.':''} Your history is preserved.</p></FormDialog>
}
async function compress(file:File){
 if(file.size>8000000||!['image/jpeg','image/png','image/webp'].includes(file.type))inputError('Use a JPG, PNG or WebP smaller than 8 MB.')
 const image=await createImageBitmap(file).catch(()=>inputError('Cannot read this image.'))
 const ratio=Math.min(1,600/Math.max(image.width,image.height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio))
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close()
 return canvas.toDataURL('image/jpeg',.82).split(',')[1]
}
export function ProductEditor({ctx,catalog,p}:{ctx:Context;catalog:Catalog;p?:Product}){
 const [category,setCategory]=useState(p?.category||''),[unit,setUnit]=useState(p?.unit||'')
 return <FormDialog onStart={()=>{setCategory(p?.category||'');setUnit(p?.unit||'')}} title={p?'Edit product':'Add product'} wide action="product" submit={p?'Save changes':'Create product'}
 trigger={p?<Button size="sm" variant="outline"><Pencil/>Edit</Button>:<Button><Plus/>Add product</Button>}
 prepare={async f=>{
 const file=f.get('file') as File
 f.delete('file')
 return {...Object.fromEntries(f),id:p?.id,image:file.size?await compress(file):f.has('remove')?'':undefined}
 }}>
 <label>Product name<input required name="name" defaultValue={p?.name} maxLength={100}/></label>
 <div className="pair"><label>SKU<input required name="sku" defaultValue={p?.sku} maxLength={64}/></label><label>Barcode (optional)<input name="barcode" defaultValue={p?.barcode} maxLength={64}/></label>
 <label>Brand<input name="brand" maxLength={80} defaultValue={p?.brand}/></label>
 <Field label="Category"><Picker label="Category" name="category" value={category} onChange={setCategory} items={catalog.categories.filter(i=>i.active||i.id===p?.category)}/></Field>
 <Field label="Unit of measurement"><Picker label="Unit" name="unit" value={unit} onChange={setUnit} items={catalog.units.filter(i=>i.active||i.id===p?.unit).map(i=>({...i,name:i.name+' · '+i.symbol}))}/></Field>
 <label>Default minimum<input required name="minimum" inputMode="decimal" defaultValue={qty(p?.minimum||'0')}/></label>
 {ctx.permissions.includes('finance')&&<label>Unit cost ({ctx.company.currency})<input name="cost" inputMode="decimal" required defaultValue={qty(p?.cost||'0')}/></label>}
 </div>
 {!catalog.categories.some(c=>c.active)&&!p&&<p className="notice">Add a category on the Categories page first.</p>}
 <label>Description<textarea rows={2} name="description" maxLength={600} defaultValue={p?.description}/></label>
 <label>Product image (optional)<input type="file" accept="image/png,image/jpeg,image/webp" name="file"/></label>
 {p?.photo&&<label className="flex items-center gap-2"><input type="checkbox" name="remove"/>Remove current photo</label>}
 </FormDialog>
}

export function CatalogPage({ctx,page,catalog,balances,initial={}}:{ctx:Context;page:Section;catalog:Catalog;balances:Balance[];initial?:{branch?:string;status?:string}}){
 const {products,categories,units}=catalog,can=(ctx.permissions.includes.bind(ctx.permissions))
 const [q,search]=useState(''),[category,cat]=useState(''),[brand,pickBrand]=useState(''),[branch,location]=useState(initial.branch||''),[filter,change]=useState(initial.status||''),[sort,order]=useState('name'),[reverse,toggle]=useState(false)
 const unitPage=page==='units',inventory=page==='inventory',finance=can('finance')
 const groups=unitPage?units:categories
 const grouped=page==='categories'||unitPage
 const branches=available(ctx)
 const byId=new Map(products.map(p=>[p.id,p]))
 const unit=(p:Product)=>units.find(u=>u.id===p.unit)?.symbol
 const categoryName=(p:Product)=>categories.find(c=>c.id===p.category)?.name
 const searchMatch=(text:string)=>text.toLowerCase().includes(q.trim().toLowerCase())
 const matches=(p:Product)=>(!category||category===p.category)&&(!brand||brand===p.brand)&&searchMatch([p.name,p.brand,p.sku,p.barcode].join(' '))
 const filtered=products.filter(p=>matches(p)&&(!filter||(filter==='active')===p.active)).sort((a,b)=>(reverse?-1:1)*(sort==='cost'?Number(a.cost)-Number(b.cost):String(a[sort as keyof Product]).localeCompare(String(b[sort as keyof Product]))))
 const rows=balances.filter(r=>byId.has(r.product)&&matches(byId.get(r.product)!)&&(!branch||r.branch===branch)&&(!filter||(filter==='Attention'?status(r)!=='In stock':status(r)===filter)))
 const brands=[...new Set(products.map(p=>p.brand).filter(Boolean))].sort().map(name=>({id:name,name}))
 const title=sections[page]
 const key=[q,category,brand,branch,filter,sort,reverse].join('-')
 return <><Heading title={title} subtitle={inventory?'On-hand quantities and reorder levels by location':grouped?'Manage your shared '+title.toLowerCase():'One product catalog for all branches'}>
 {inventory&&can('export')&&<Button asChild variant="outline"><a download href={'/export?'+new URLSearchParams({branch,category,brand,q,status:filter})}><Download/>Export</a></Button>}
 {inventory&&can('add')&&<ImportDialog ctx={ctx}/>}
 {inventory&&<MovementDialog ctx={ctx} catalog={catalog} balances={balances} branchId={branch}/>}
 {!inventory&&can('create')&&(grouped?<GroupEditor unit={unitPage}/>:<ProductEditor ctx={ctx} catalog={catalog}/>)}
 </Heading>
 <section className="panel">
 <div className="filters">
 <SearchBox value={q} set={search} placeholder={grouped?'Search by name':'Search product, SKU or barcode'}/>
 {inventory&&<Picker label="Branch" items={branches} value={branch} onChange={location} all="All branches"/>}
 {!grouped&&<><Picker label="Category" items={categories} value={category} onChange={cat} all="All categories"/><Picker label="Brand" items={brands} value={brand} onChange={pickBrand} all="All brands"/></>}
 <select aria-label="Status" value={filter} onChange={e=>change(e.target.value)}><option value="">All statuses</option>{inventory?['In stock','Low stock','Out of stock','Attention'].map(k=><option key={k}>{k}</option>):<><option value="active">Active</option><option value="archived">Archived</option></>}</select>
 {page==='products'&&<div className="flex gap-1"><select aria-label="Sort by" value={sort} onChange={e=>order(e.target.value)}><option value="name">Name</option><option value="sku">SKU</option><option value="brand">Brand</option>{finance&&<option value="cost">Unit cost</option>}<option value="updated_at">Updated</option></select><Button aria-label="Reverse sort" size="icon" variant="outline" onClick={()=>toggle(!reverse)}>{reverse?<ArrowUpAZ/>:<ArrowDownAZ/>}</Button></div>}
 </div>
 {grouped?<Grid key={key} rows={groups.filter(g=>searchMatch(g.name)&&(!filter||(filter==='active')===g.active))} heads={['Name','Products','Status','Actions']} rowKey={g=>g.id} cells={g=>[<strong key="name">{g.name}{'symbol' in g?' · '+g.symbol:''}</strong>,products.filter(p=>p[unitPage?'unit':'category']===g.id).length,<Status key="status" active={g.active}/>,<div className="actions" key="actions">{can('edit')&&<GroupEditor unit={unitPage} g={g}/>}{can('archive')&&<Toggle type={unitPage?'unit':'category'} item={g}/>}</div>]}/>:
 inventory?<Grid key={key} rows={rows} rowKey={r=>r.branch+r.product} heads={['Product','Branch','On hand','Minimum','Status',...(finance?['Value']:[]),'Actions']} cells={r=>{
 const p=byId.get(r.product)!,place=branches.find(b=>b.id===r.branch)?.name
 return [<ProductName key="name" p={p}/>,place,<strong key="qty">{qty(r.quantity)} {unit(p)}</strong>,qty(r.minimum),
 <span key="status" className={'badge '+(status(r)==='Low stock'?'gold':status(r)==='Out of stock'?'red':'')}>{status(r)}</span>,
 ...(finance?[money(r.value!,ctx.company.currency)]:[]),
 <div key="actions" className="actions"><MovementDialog ctx={ctx} catalog={catalog} balances={balances} branchId={r.branch} productId={p.id}/>{can('edit')&&<FormDialog title="Branch minimum" action="threshold" defaults={{id:p.id,branch:r.branch}} trigger={<Button aria-label={'Set minimum for '+p.name} title="Set minimum" size="icon-sm" variant="ghost"><SlidersHorizontal/></Button>}>
 <p>{p.name} · {place}</p><label>Minimum ({unit(p)})<input name="minimum" inputMode="decimal" placeholder={qty(p.minimum)} defaultValue={r.custom?qty(r.minimum):''}/></label><p className="muted">Leave blank to use the product default of {qty(p.minimum)}.</p></FormDialog>}</div>]
 }}/>:
 <Grid key={key} rows={filtered} rowKey={p=>p.id} heads={['Product','Category','Unit','Minimum',...(finance?['Unit cost']:[]),'Status','Actions']} cells={p=>[<ProductName key="name" p={p}/>,categoryName(p),unit(p),qty(p.minimum),...(finance?[qty(p.cost!)+' '+ctx.company.currency]:[]),<Status key="status" active={p.active}/>,<div key="actions" className="actions">{can('edit')&&<ProductEditor ctx={ctx} catalog={catalog} p={p}/>}{can('archive')&&<Toggle type="product" item={p}/>}</div>]}/>}
 </section></>
}
