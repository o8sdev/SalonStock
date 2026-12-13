'use client'
import {useState} from 'react'
import {Plus,Pencil,Archive,ArchiveRestore,MapPin,UserPlus,Store} from 'lucide-react'
import {capabilities,roles,type Context,type Branch,type Employee,type Role} from '@/lib/model'
import {FormDialog,Heading,Empty,Picker,Field,Status} from './common'
import {Button} from './ui/button'

function EditBranch({b}:{b?:Branch}){
 return <FormDialog trigger={b?<Button variant="outline" size="sm"><Pencil/>Edit</Button>:<Button><Plus/>Add branch</Button>} title={b?'Edit branch':'Add branch'} action="branch" defaults={{id:b?.id}} submit={b?'Save changes':'Create branch'}>
 <label>Branch name<input name="name" defaultValue={b?.name} required maxLength={80}/></label>
 <label>Address<input name="address" required defaultValue={b?.address} maxLength={220}/></label>
 <label>Contact details (optional)<input name="contact" defaultValue={b?.contact} maxLength={150}/></label>
 </FormDialog>
}
export function Branches({ctx}:{ctx:Context}){
 const edit=ctx.permissions.includes('branches')
 return <><Heading title="Branches" subtitle="Locations and contact details">{edit&&<EditBranch/>}</Heading>
 {ctx.branches.length?<div className="cards">{ctx.branches.map(b=><section className="panel p-5" key={b.id}><div className="spread"><span className="tile"><Store size={20}/></span><Status active={b.active}/></div>
 <h2 className="mt-5">{b.name}</h2><p className="muted flex gap-1 mt-1"><MapPin size={15}/>{b.address}</p><p className="muted mt-1">{b.contact}</p>
 {edit&&<div className="flex pt-5 gap-2"><EditBranch b={b}/>
 <FormDialog action="branchStatus" title={b.active?'Archive branch':'Restore branch'} danger={b.active} defaults={{id:b.id,active:!b.active}} submit={b.active?'Archive':'Restore'} trigger={<Button variant="ghost" size="sm">{b.active?<><Archive/>Archive</>:<><ArchiveRestore/>Restore</>}</Button>}>
 <p>{b.active?'Stop stock operations at':'Reopen'} <strong>{b.name}</strong>? All stock and history will be preserved.</p></FormDialog></div>}
 </section>)}</div>:<Empty>No branches to show.</Empty>}</>
}
function EditEmployee({ctx,user}:{ctx:Context;user?:Employee}){
 const [role,setRole]=useState<Role>(user?.role||'employee')
 const root=ctx.me.role==='super_admin'
 return <FormDialog onStart={()=>setRole(user?.role||'employee')} title={user?'Edit employee':'Invite employee'} trigger={user?<Button size="sm" variant="outline">Manage</Button>:<Button><UserPlus/>Invite employee</Button>} action={user?'employee':'invite'} wide submit={user?'Save permissions':'Send invitation'}
 prepare={f=>({id:user?.id,email:f.get('email'),role,name:f.get('name'),active:user?.active??true,branches:f.getAll('branchIds'),overrides:Object.fromEntries(Object.keys(capabilities).filter(k=>f.get(k)).map(k=>[k,f.get(k)==='yes']))})}>
 <div className="pair"><label>Full name<input required name="name" defaultValue={user?.name} maxLength={80}/></label><label>Work email<input type="email" required disabled={!!user} name="email" defaultValue={user?.email}/></label></div>
 <label>Role<select value={role} onChange={e=>setRole(e.target.value as Role)}>{Object.entries(roles).filter(([r])=>root||['employee','viewer'].includes(r)).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
 {role==='super_admin'?<p className="notice">Full control over every branch, employee and company setting.</p>:<>
 <fieldset><legend className="label mb-2">Assigned branches</legend><div className="pair">{ctx.branches.filter(b=>b.assigned).map(b=><label className="flex gap-2 items-center" key={b.id}><input type="checkbox" name="branchIds" value={b.id} defaultChecked={user?.branches.includes(b.id)}/>{b.name}{!b.active?' (archived)':''}</label>)}</div></fieldset>
 <fieldset><legend className="label mb-2">Individual permissions</legend>
 {Object.entries(capabilities).map(([k,v])=>{
 const value=user?.overrides[k as keyof typeof capabilities]
 const yes=role==='manager'?!['users','branches'].includes(k):role==='viewer'?k==='view':['view','add','remove'].includes(k)
 return <label key={k} className="permission">{v}<select name={k} defaultValue={value===undefined?'':value?'yes':'no'}><option value="">Default · {yes?'Allow':'Deny'}</option><option value="yes">Allow</option><option value="no">Deny</option></select></label>
 })}</fieldset></>}
 </FormDialog>
}
export function Users({ctx,team}:{ctx:Context;team:Employee[]}){
 return <><Heading title="Users & permissions" subtitle="Control employee access by role and branch"><EditEmployee ctx={ctx}/></Heading>
 <section className="panel">{team.map(u=><div className="employee" key={u.id}>
 <div><strong>{u.name}</strong>{u.id===ctx.me.id?' (you)':''}<div className="muted">{u.email}</div></div>
 <div>{roles[u.role]}<div className="muted">{u.role==='super_admin'?'All branches':ctx.branches.filter(b=>u.branches.includes(b.id)).map(b=>b.name).join(', ')}</div></div>
 <span className={u.active?'badge':'badge gray'}>{u.active?'Active':'Deactivated'}</span>
 {u.id!==ctx.me.id&&<div className="flex gap-2"><EditEmployee user={u} ctx={ctx}/>
 <FormDialog title={u.active?'Deactivate employee':'Reactivate employee'} danger={u.active} submit={u.active?'Deactivate':'Reactivate'} defaults={{...u,active:!u.active}} trigger={<Button variant="ghost" size="sm">{u.active?'Deactivate':'Reactivate'}</Button>} action="employee">
 <p>{u.active?'Revoke access for':'Restore access for'} {u.name}? They will need to sign in again.</p></FormDialog></div>}
 </div>)}</section></>
}
export function Settings({ctx}:{ctx:Context}){
 const c=ctx.company
 const [currency,setCurrency]=useState(c.currency),[zone,setZone]=useState(c.timezone)
 const items=(list:string[])=>list.map(id=>({id,name:id}))
 return <><Heading title="Settings" subtitle="Company preferences and your account"/>
 <section className="panel p-6 max-w-2xl"><h2>Company profile</h2>
 {Object.entries({'Company name':c.name,Currency:c.currency,'Time zone':c.timezone}).map(([k,v])=><div className="spread border-b py-4" key={k}><span className="muted">{k}</span>{v}</div>)}
 {ctx.me.role==='super_admin'&&<FormDialog onStart={()=>{setCurrency(c.currency);setZone(c.timezone)}} title="Edit company" trigger={<Button variant="outline" className="mt-5"><Pencil/>Edit company</Button>} action="settings">
 <label>Company name<input name="name" required defaultValue={c.name} maxLength={80}/></label>
 <Field label="Currency"><Picker name="currency" label="Currency" value={currency} onChange={setCurrency} items={items(Intl.supportedValuesOf('currency'))}/></Field>
 <Field label="Time zone"><Picker name="timezone" label="Time zone" value={zone} onChange={setZone} items={items(['UTC',...Intl.supportedValuesOf('timeZone')])}/></Field>
 {currency!==c.currency&&<p className="notice">Changing the currency relabels current costs without converting amounts.</p>}</FormDialog>}
 <h2 className="mt-8">Your account</h2><p className="mt-3">{ctx.me.name} · {roles[ctx.me.role]}</p><p className="muted">{ctx.me.email}</p></section></>
}
