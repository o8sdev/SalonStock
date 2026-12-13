'use server'
import {invitations,session} from './session'
import {validation} from './validate'
import {movePermission,reasonRequired,type Permission,type Result} from './model'
const required:Record<keyof typeof validation, Permission|null>={
 import:'add',movement:'view',product:'create',category:'create',unit:'create',productStatus:'archive',unitStatus:'archive',categoryStatus:'archive',threshold:'edit',
 branch:'branches',branchStatus:'branches',employee:'users',invite:'users',settings:null
}
function readable(error:{code:string;message:string}):Result{
 if(error.code==='23505')return {error:'This name, SKU or account already exists.'}
 if(error.code==='P0001')return {error:error.message}
 return {error:'Could not save. Check your entries and try again.'}
}
export async function save(action:string,values:Record<string,unknown>):Promise<Result>{
 const {db,context}=await session()
 if(!Object.hasOwn(validation,action))return {error:'Unknown operation.'}
 const key=action as keyof typeof validation
 const result=validation[key].safeParse(values)
 if(!result.success){const issue=result.error.issues[0];return {error:[issue.path.join(' '),issue.message].join(' · ')}}
 const must=required[key]==='create'&&'id' in result.data&&result.data.id?'edit':required[key]
 if(must?!context.permissions.includes(must):context.me.role!=='super_admin')return {error:'Access denied.'}
 const d:Record<string,unknown>={...result.data,action}
 if(action==='import'){
   if(!context.permissions.includes('view')||!context.branches.some(b=>b.assigned&&b.active&&b.id===d.branch))return {error:'Access denied.'}
   const {error}=await db.rpc('petal_post',{d})
   return error?readable(error):{ok:true}
 }
 if(action==='movement'){
   const tx=validation.movement.parse(values)
   const branches=context.branches.filter(b=>b.assigned&&b.active).map(b=>b.id)
   if(!context.permissions.includes(movePermission(tx.kind))||!branches.includes(tx.branch))return {error:'Access denied.'}
   if(tx.kind==='transfer'&&(!tx.destination||!branches.includes(tx.destination)||tx.destination===tx.branch))return {error:'Choose two different assigned branches.'}
   if(reasonRequired(tx.kind)&&!tx.note)return {error:'Enter a reason.'}
   const {error}=await db.rpc('petal_post',{d:JSON.parse(JSON.stringify(d))})
   return error?readable(error):{ok:true}
 }
 if(action==='invite'){
  const pre=await db.rpc('petal_organization',{d:{...d,action:'validateInvite'}})
  if(pre.error)return readable(pre.error)
  if(!process.env.SUPABASE_SECRET_KEY)return {error:'The administrator must configure the invitation key.'}
  const invite=await invitations().inviteUserByEmail(String(d.email))
  if(invite.error)return {error:'Invitation failed. Check the email, existing accounts and email delivery limits.'}
  d.id=invite.data.user.id
 }
 const org=['invite','employee','branch','settings','branchStatus'].includes(action)
 if(!org&&(!context.permissions.includes('view')||(d.cost!==undefined&&!context.permissions.includes('finance'))))return {error:'Access denied.'}
 const {error}=await db.rpc(org?'petal_organization':'petal_catalog_write',{d})
 if(error && action==='invite')return {error:'The email was sent, but access was not assigned. Follow the recovery instructions.'}
 return error?readable(error):{ok:true}
}
