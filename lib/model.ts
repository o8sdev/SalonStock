import Decimal from 'decimal.js'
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
export const sections={dashboard:'Dashboard',inventory:'Inventory',movements:'Stock movements',transfers:'Branch transfers',products:'Products',categories:'Categories',units:'Units of measurement',branches:'Branches',users:'Users & permissions',activity:'Activity history',settings:'Settings'}
export type Section=keyof typeof sections
export function allowed(s:Section,p:Permission[]){
 if(s==='activity')return p.includes('logs')
 if(['movements','transfers','inventory','products','categories','units'].includes(s))return p.includes('view')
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
export function status(row:Balance){return new Decimal(row.quantity).isZero()?'Out of stock':new Decimal(row.quantity).lte(row.minimum)?'Low stock':'In stock'}
export const kinds={receive:'Receive stock',consume:'Consumption',remove:'Remove stock',return:'Return to stock',damaged:'Damaged',expired:'Expired',adjust_in:'Adjustment (+)',adjust_out:'Adjustment (−)',transfer:'Transfer'}
export type Kind=keyof typeof kinds
export const movePermission=(kind:Kind):Permission=>kind==='transfer'?'transfer':['receive','return','adjust_in'].includes(kind)?'add':'remove'
export const reasonRequired=(kind:Kind)=>['damaged','expired','adjust_in','adjust_out','remove'].includes(kind)
export type Movement={id:string;kind:Kind;product_name:string;employee:string;branch:string;counterpart:string|null;transfer_id:string|null;sku:string;symbol:string;delta:string;after_quantity:string;created_at:string;note:string;cost:string|null;currency:string|null}
export type EventRow={id:string;action:string;employee:string;branch:string|null;record_id:string;label:string;created_at:string}
export function dateTime(ctx:Context,stamp:string){
 return new Intl.DateTimeFormat('en-GB',{timeZone:ctx.company.timezone,day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(stamp))
}
export type Filter={branch?:string;start?:string;end?:string;product?:string;kind?:string;page?:string;status?:string}
