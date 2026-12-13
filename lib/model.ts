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
export const sections={dashboard:'Dashboard',inventory:'Inventory',products:'Products',categories:'Categories',units:'Units of measurement',branches:'Branches',users:'Users & permissions',settings:'Settings'}
export type Section=keyof typeof sections
export function allowed(s:Section,p:Permission[]){
 if(['inventory','products','categories','units'].includes(s))return p.includes('view')
 if(s==='users')return p.includes('users')
 return true
}
export type Group=Named & {active:boolean}
export type Unit=Group & {symbol:string}
export type Product=Group & {sku:string;barcode:string;brand:string;category:string;unit:string;cost:string|null;description:string;minimum:string;photo:boolean;created_at:string;updated_at:string}
export type Catalog={products:Product[];categories:Group[];units:Unit[]}
export type Balance={product:string;branch:string;quantity:string;minimum:string;custom:boolean;value:string|null}
export const qty=(q:string)=>q.includes('.')?q.replace(/0+$/,'').replace(/\.$/,''):q
export const money=(n:string,c:string)=>new Intl.NumberFormat('en-US',{style:'currency',currency:c,currencyDisplay:'narrowSymbol',minimumFractionDigits:2,maximumFractionDigits:2}).format(n as unknown as number)
export function status(row:Balance){return Number(row.quantity)===0?'Out of stock':Number(row.quantity)<=Number(row.minimum)?'Low stock':'In stock'}
