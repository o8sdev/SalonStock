import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { verifyProject } from './check-auth.mjs'
const [address, fullName] = process.argv.slice(2)
const email = z.email().parse(address).toLowerCase()
const name = z.string().trim().min(1).max(80).parse(fullName)
if (
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_PUBLISHABLE_KEY ||
  !process.env.SUPABASE_SECRET_KEY
)
  throw Error('Supabase ünvanını və hər iki API açarını təyin edin.')
await verifyProject(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY)
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const listed = await db.auth.admin.listUsers({ page: 1, perPage: 1 })
if (listed.error) throw listed.error
if (listed.data.users.length)
  throw Error(
    'İlkin quraşdırma üçün Auth istifadəçi siyahısı boş olmalıdır. Yarımçıq qalmış dəvət üçün bərpa təlimatına baxın.',
  )
const { data, error } = await db.auth.admin.inviteUserByEmail(email)
if (error) throw error
const result = await db.rpc('petal_bootstrap', { owner_id: data.user.id, full_name: name })
if (result.error)
  throw Error('Dəvət göndərildi, amma profil yaradılmadı. İlkin hesabın bərpa addımlarına baxın.')
console.log('Baş administrator dəvət edildi. Şifrə yaratmaq üçün e-poçtdakı keçidi açın.')
