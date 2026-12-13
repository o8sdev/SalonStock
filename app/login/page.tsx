import {SignIn} from '@/components/sign-in'
import {configured} from '@/lib/session'
export default async function Login({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const query=await searchParams
 return <SignIn mode="login" notice={!configured()?'Connect Supabase using the setup guide to enable sign-in.':query.updated?'Password saved. Sign in with your new password.':query.access?'Your access has ended. Contact your administrator.':undefined}/>
}
