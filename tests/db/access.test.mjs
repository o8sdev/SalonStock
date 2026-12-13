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
