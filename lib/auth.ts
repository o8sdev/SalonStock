'use server'
import { z } from 'zod'
import { redirect } from 'next/navigation'
import {client,configured} from './session'

export async function authenticate(_previous:string,form:FormData){
  if(!configured())return 'Complete the local Supabase setup in the README before signing in.'
  const db=await client()
  const mode=form.get('mode')
  const pw=z.string().min(1).max(256).safeParse(form.get('password'))
  if(mode==='password'){
    if(!pw.success || pw.data.length<12 || new TextEncoder().encode(pw.data).length>72) return 'Use at least 12 characters and at most 72 bytes.'
    if(pw.data!==form.get('confirm'))return 'Passwords do not match.'
    const link=z.object({type:z.enum(['invite','recovery']),token_hash:z.string().regex(/^[\w-]{20,180}$/)}).safeParse(Object.fromEntries(form))
    if(!link.success)return 'Open the link in your invitation or recovery email.'
    const {error}=await db.auth.verifyOtp(link.data)
    if(error)return 'This link is invalid or has expired. Request a new password link.'
    const update=await db.auth.updateUser({password:pw.data})
    await db.auth.signOut()
    if(update.error)return 'Unable to set that password. Request a new recovery link and choose a different password.'
    redirect('/login?updated=1')
  }
  const email=z.email().max(254).safeParse(form.get('email'))
  if(!email.success)return 'Enter a valid email address.'
  if(mode==='recover'){
    await db.auth.resetPasswordForEmail(email.data)
    return 'If this email has access, a password link will arrive shortly.'
  }
  if(!pw.success||mode!=='login')return 'Enter your password.'
  const {error}=await db.auth.signInWithPassword({email:email.data,password:pw.data})
  if(error)return 'Unable to sign in. Check your email and password and try again.'
  const profile=await db.rpc('petal_context')
  if(profile.error||!profile.data){
    await db.auth.signOut({scope:'local'})
    return 'Your workspace is unavailable. Contact your administrator.'
  }
  redirect('/dashboard')
}
export async function logout(){
  const db=await client()
  await db.auth.signOut({scope:'local'})
  redirect('/login')
}
