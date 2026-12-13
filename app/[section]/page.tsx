import {notFound,redirect} from 'next/navigation'
import {session} from '@/lib/session'
import {allowed,sections,type Section} from '@/lib/model'
import {CatalogPage} from '@/components/catalog'
import {Shell} from '@/components/shell'
import {Branches,Users,Settings} from '@/components/organization'
export const dynamic='force-dynamic'
type Props={params:Promise<{section:string}>}
export async function generateMetadata({params}:Props){const {section}=await params;return {title:sections[section as Section]||'Inventory'}}
export default async function Workspace({params}:Props){
 const page=(await params).section as Section
 if(!Object.hasOwn(sections,page))notFound()
 const {db,context:ctx}=await session()
 if(!allowed(page,ctx.permissions))redirect('/dashboard')
 let content
 if(['inventory','products','categories','units'].includes(page)){
  const [catalog,stock]=await Promise.all([db.rpc('petal_catalog'),page==='inventory'?db.rpc('petal_inventory'):null])
  if(!catalog.data||stock?.error)throw Error('Could not read catalog')
  content=<CatalogPage page={page} ctx={ctx} catalog={catalog.data} balances={stock?.data||[]}/>
 }
 if(page==='branches')content=<Branches ctx={ctx}/>
 if(page==='settings')content=<Settings ctx={ctx}/>
 if(page==='users'){
  const {data,error}=await db.rpc('petal_team')
  if(error)throw Error('Could not load employees')
  content=<Users team={data} ctx={ctx}/>
 }
 if(page==='dashboard')content=<h1>{ctx.company.name}</h1>
 return <Shell page={page} ctx={ctx}>{content}</Shell>
}
