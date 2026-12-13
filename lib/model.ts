export const roles={super_admin:'Super Admin',manager:'Branch Manager',employee:'Employee',viewer:'Viewer'}
export const capabilities={view:'View inventory',add:'Add stock',remove:'Remove stock',transfer:'Transfer stock',create:'Create products',edit:'Edit products',archive:'Archive products',finance:'View financial values',branches:'Manage branches',users:'Manage users',logs:'View activity history',export:'Export reports'}
export type Role=keyof typeof roles
export type Permission=keyof typeof capabilities
export type Named={id:string;name:string}
export type Employee=Named & {role:Role;email:string;active:boolean;branches:string[];overrides:Partial<Record<Permission,boolean>>}
export type Branch=Named & {address:string;contact:string;active:boolean;assigned:boolean}
export type Context={me:Omit<Employee,'branches'>;permissions:Permission[];branches:Branch[];company:{name:string;currency:string;timezone:string}}
export type Result={error?:string;ok?:boolean}
export const available=(ctx:Context)=>ctx.branches.filter(b=>b.active&&b.assigned)
export const sections={dashboard:'Dashboard',branches:'Branches',users:'Users & permissions',settings:'Settings'}
export type Section=keyof typeof sections
export function allowed(s:Section,p:Permission[]){
 if(s==='users')return p.includes('users')
 return true
}
