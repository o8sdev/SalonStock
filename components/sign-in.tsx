'use client'
import Link from 'next/link'
import {useActionState,useState} from 'react'
import {authenticate} from '@/lib/auth'
import {Brand} from './brand'
import {Button} from './ui/button'
import {ArrowRight,Eye,EyeOff,LockKeyhole} from 'lucide-react'

export function SignIn({mode,notice}:{mode:'login'|'password'|'recover',notice?:string}){
 const [result,action,busy]=useActionState(authenticate,'')
 const [show,setShow]=useState(false)
 const reset=mode==='password'
 const login=mode==='login'
 return <main className="gateway">
   <section className="welcome"><Brand/><div className="botanical" aria-hidden="true"><svg viewBox="0 0 600 780" fill="none">
     {Array.from({length:23},(_,n)=><g key={n} stroke="currentColor" strokeWidth="1.15" opacity={0.78-n*0.018}>
       <path d={`M308 778 Q${340+n*5} ${330+n*9} ${150+n*8} 58 Q${-65+n*13} ${362+n*5} 308 778Z`}/>
       <path d={`M308 778 Q${270+n*8} ${408+n*5} 559 ${213+n*10} Q${634-n*10} 555 308 778Z`}/>
       <path d={`M308 778 Q${230-n*6} ${522+n*7} -40 ${450+n*9} Q43 ${754-n*5} 308 778Z`}/>
     </g>)}</svg></div><div className="welcome-copy">Salon inventory</div></section>
   <section className="access"><div><div className="mobile-brand"><Brand/></div>
   <h1>{login?'Welcome back':reset?'Set your password':'Reset password'}</h1>
   <p>{login?'Sign in to your inventory workspace.':reset?'Use at least 12 characters for your new password.':'Enter your work email to receive a secure link.'}</p>
   <form action={form=>{const hash=new URLSearchParams(location.hash.slice(1));if(reset){form.set('token_hash',hash.get('token_hash')||'');form.set('type',hash.get('type')||'')}action(form)}}>
    <input type="hidden" name="mode" value={mode}/>
    {!reset&&<label>Work email<input type="email" autoComplete="email" name="email" placeholder="you@salon.com" required/></label>}
    {(login||reset)&&<div><div className="flex items-center justify-between mb-2"><label htmlFor="pw">{reset?'New password':'Password'}</label>{login&&<Link href="/recover">Forgot password?</Link>}</div>
    <div className="relative"><input id="pw" type={show?'text':'password'} autoComplete={reset?'new-password':'current-password'} minLength={reset?12:1} name="password" required placeholder="Enter your password"/><button className="absolute right-0 inset-y-0 px-4" type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></div>}
    {reset&&<label>Confirm password<input type="password" name="confirm" autoComplete="new-password" required/></label>}
    {(result||notice)&&<p className="notice" role="status">{result||notice}</p>}
    <Button className="w-full h-12 mt-1" disabled={busy}>{busy?'Please wait…':login?'Sign in':reset?'Save password':'Send password link'} <ArrowRight/></Button>
   </form>
   <div className="mt-8 flex gap-2 text-xs justify-center items-center text-muted-foreground">{login?<><LockKeyhole size={14}/>Private employee access</>:<Link href={reset?'/recover':'/login'}>{reset?'Request a new link':'Back to sign in'}</Link>}</div>
   </div></section></main>
}
