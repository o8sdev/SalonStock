import {session} from '@/lib/session'
import {logout} from '@/lib/auth'
export default async function Dashboard(){
  const {context}=await session()
  return <main><h1>{context.company.name}</h1><p>Signed in as {context.me.name}</p><form action={logout}><button>Sign out</button></form></main>
}
