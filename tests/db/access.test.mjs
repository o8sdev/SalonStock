import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID as uuid} from 'node:crypto'
import pg from 'pg'
const connectionString=process.env.PETAL_TEST_DATABASE_URL
if(!connectionString||!['localhost','127.0.0.1'].includes(new URL(connectionString).hostname)||process.env.PETAL_TEST_DISPOSABLE!=='yes')throw Error('Use a disposable local Supabase test database. See README.')
const pool=new pg.Pool({connectionString,max:12})
after(()=>pool.end())
const tag=uuid().slice(0,8)
async function identity(name){
 const id=uuid(),sid=uuid(),email=name+tag+'@test.invalid'
 await pool.query('insert into auth.users(id,email,invited_at) values($1,$2,now())',[id,email])
 await pool.query('insert into auth.sessions(id,user_id,created_at) values($1,$2,now())',[sid,id])
 return {id,sid,name,email}
}
async function as(user,sql,params=[]){
 const client=await pool.connect()
 try{
  await client.query('begin')
  await client.query(user?'set local role authenticated':'set local role anon')
  await client.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:user?.id,session_id:user?.sid})])
  const result=await client.query(sql,params)
  await client.query('commit')
  return result.rows[0]?.result
 }catch(e){await client.query('rollback');throw e}finally{client.release()}
}
const org=(u,d)=>as(u,'select public.petal_organization($1) result',[d])
const context=u=>as(u,'select public.petal_context() result')
const owner=await identity('owner')
await pool.query("insert into petal.profiles(id,name,email,role) values ($1,'Owner',$2,'super_admin')",[owner.id,owner.email])
const branch=name=>org(owner,{action:'branch',name:name+tag,address:'Local test',contact:''})
const a=await branch('A'),b=await branch('B')
const manager=await identity('manager'),staff=await identity('employee'),viewer=await identity('viewer')
function assign(user,role,branches,overrides={},active=true,action='employee'){
 return {id:user.id,name:user.name,email:user.email,role,branches,overrides,active,action}
}
for(const [user,role,locations] of [[manager,'manager',[a,b]],[staff,'employee',[a]],[viewer,'viewer',[a]]]){
 await org(owner,assign(user,role,locations,{},true,'invite'))
}
test('default permissions, isolated branches and unprovisioned sessions',async()=>{
 await assert.rejects(context(null),/permission denied/)
 assert.equal(await context(await identity('outsider')),null)
 assert.equal((await context(owner)).permissions.length,12)
 assert.deepEqual((await context(manager)).permissions,['add','archive','create','edit','export','finance','logs','remove','transfer','view'])
 assert.deepEqual((await context(staff)).permissions,['add','remove','view'])
 assert.deepEqual((await context(viewer)).permissions,['view'])
 assert.deepEqual((await context(staff)).branches.map(x=>x.id),[a])
 assert.deepEqual(await as(viewer,'select public.petal_team() result'),[])
 await assert.rejects(org(manager,{action:'branchStatus',id:b,active:false}),/Access denied/)
 await assert.rejects(org(manager,{action:'settings',name:'X',timezone:'UTC',currency:'USD'}),/Access denied/)
 await assert.rejects(as(staff,"update petal.profiles set role='super_admin'"),/permission denied/)
 await assert.rejects(as(viewer,'select public.petal_bootstrap($1,$2) result',[viewer.id,'Viewer']),/permission denied/)
})
test('cannot self-promote or delegate a stronger grant or a different branch',async()=>{
 await org(owner,assign(staff,'employee',[a],{users:true,remove:false}))
 assert.deepEqual((await context(staff)).permissions,['add','users','view'])
 await assert.rejects(org(staff,assign(staff,'super_admin',[])))
 await assert.rejects(org(staff,assign(viewer,'viewer',[b])))
 await assert.rejects(org(staff,assign(viewer,'viewer',[a],{finance:true})))
 await assert.rejects(org(staff,assign(owner,'viewer',[a])))
 await org(staff,assign(viewer,'viewer',[a],{add:true}))
 assert.ok((await context(viewer)).permissions.includes('add'))
 await org(owner,assign(staff,'employee',[a]))
 await org(owner,assign(viewer,'viewer',[a]))
})
test('revocation and reactivation invalidate old sessions',async()=>{
 const user=await identity('disable')
 await org(owner,assign(user,'viewer',[b],{},true,'invite'))
 assert.ok(await context(user))
 await org(owner,assign(user,'viewer',[b],{},false))
 assert.equal(await context(user),null)
 await org(owner,assign(user,'viewer',[b]))
 assert.equal(await context(user),null)
})
const catalog=(u,d)=>as(u,'select public.petal_catalog_write($1) result',[d])
const read=u=>as(u,'select public.petal_catalog() result')
const inventory=(u,exp=false)=>as(u,'select public.petal_inventory($1) result',[exp])
const category=await catalog(owner,{action:'category',name:'Test '+tag})
const unit=await catalog(owner,{action:'unit',name:'Package',symbol:tag})
const product={action:'product',name:'Rose mask',sku:'RM'+tag,category,unit,brand:'Petal',barcode:'',description:'',minimum:'4.002',cost:'12.5012'}
const item=await catalog(manager,product)
test('catalog constraints and explicit edit grants keep prices private',async()=>{
 await assert.rejects(catalog(owner,{...product,sku:product.sku.toLowerCase()}),/duplicate/)
 await assert.rejects(catalog(owner,{...product,id:item,cost:'1.12345'}))
 await assert.rejects(catalog(owner,{...product,id:item,minimum:'-5'}))
 await assert.rejects(catalog(viewer,{...product,id:item}))
 await assert.rejects(catalog(staff,{action:'productStatus',id:item,active:false}))
 const visible=(await read(manager)).products.find(p=>p.id===item)
 assert.equal(visible.cost,'12.5012')
 assert.equal((await read(staff)).products.find(p=>p.id===item).cost,null)
 assert.equal(await as(viewer,'select count(*)::int result from petal.costs'),0)
 await org(owner,assign(viewer,'viewer',[a],{edit:true}))
 await assert.rejects(catalog(viewer,{...product,id:item,cost:'25'}),/Access denied/)
 await catalog(viewer,{...product,id:item,cost:undefined,name:'Rose'})
 await org(owner,assign(viewer,'viewer',[a]))
})
test('independent minimums, optional inventory and blocked direct edits',async()=>{
 await catalog(manager,{action:'threshold',branch:a,id:item,minimum:'5.5'})
 const rows=(await inventory(manager)).filter(r=>r.product===item)
 assert.equal(rows.length,2)
 assert.equal(rows.find(r=>r.branch===a).minimum,'5.5000')
 assert.equal(rows.find(r=>r.branch===b).minimum,'4.0020')
 assert.ok((await inventory(staff)).every(r=>r.branch===a&&r.value===null))
 assert.deepEqual(await inventory(staff,true),[])
 await assert.rejects(as(owner,'update petal.balances set quantity=12'),/permission denied/)
 await org(owner,assign(viewer,'viewer',[a],{view:false}))
 assert.equal(await read(viewer),null)
 assert.deepEqual(await inventory(viewer),[])
 await org(owner,assign(viewer,'viewer',[a]))
 await catalog(manager,{action:'productStatus',id:item,active:false})
 assert.ok(!(await inventory(manager)).some(r=>r.product===item))
 await catalog(manager,{action:'productStatus',id:item,active:true})
})
