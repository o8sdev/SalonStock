import type { Context } from './model'
import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

export const configured = () =>
  Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && process.env.APP_URL)
export const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.APP_URL?.startsWith('https://'),
  sameSite: 'lax' as const,
  path: '/',
})
export async function client() {
  const jar = await cookies()
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: cookieOptions(),
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items) {
        try {
          items.forEach(({ name, value, options }) =>
            jar.set(name, value, { ...options, ...cookieOptions() }),
          )
        } catch {
          // Server components are read-only. The proxy persists token refreshes.
        }
      },
    },
  })
}
export function invitations() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  }).auth.admin
}
export const session = cache(async () => {
  if (!configured()) redirect('/login')
  const db = await client()
  const {
    data: { user },
  } = await db.auth.getUser()
  if (!user) redirect('/login')
  const { data, error } = await db.rpc('petal_context')
  if (error) throw Error('İş sahəsi yüklənmədi.')
  if (!data || data.me.id !== user.id) redirect('/login?access=denied')
  return { db, context: data as Context }
})
