'use server'
import { z } from 'zod'
import { redirect } from 'next/navigation'
import { client, configured } from './session'

export async function authenticate(_previous: string, form: FormData) {
  if (!configured()) return 'Əvvəlcə təlimata uyğun olaraq Supabase bağlantısını qurun.'
  const db = await client()
  const mode = form.get('mode')
  const pw = z.string().min(1).max(256).safeParse(form.get('password'))
  if (mode === 'password') {
    if (!pw.success || pw.data.length < 12 || new TextEncoder().encode(pw.data).length > 72)
      return 'Şifrə ən azı 12 simvoldan ibarət olmalı və 72 baytı keçməməlidir.'
    if (pw.data !== form.get('confirm')) return 'Şifrələr uyğun gəlmir.'
    const link = z
      .object({ type: z.enum(['invite', 'recovery']), token_hash: z.string().regex(/^[\w-]{20,180}$/) })
      .safeParse(Object.fromEntries(form))
    if (!link.success) return 'Dəvət və ya bərpa məktubundakı keçidi açın.'
    const { error } = await db.auth.verifyOtp(link.data)
    if (error) return 'Keçid etibarsızdır və ya vaxtı bitib. Yeni bərpa keçidi istəyin.'
    const update = await db.auth.updateUser({ password: pw.data })
    await db.auth.signOut()
    if (update.error)
      return 'Şifrəni yadda saxlamaq mümkün olmadı. Yeni bərpa keçidi istəyin və başqa şifrə seçin.'
    redirect('/login?updated=1')
  }
  const email = z.email().max(254).safeParse(form.get('email'))
  if (!email.success) return 'Düzgün e-poçt ünvanı daxil edin.'
  if (mode === 'recover') {
    await db.auth.resetPasswordForEmail(email.data)
    return 'Bu ünvana bağlı hesab varsa, bərpa keçidi tezliklə göndəriləcək.'
  }
  if (!pw.success || mode !== 'login') return 'Şifrənizi daxil edin.'
  const { error } = await db.auth.signInWithPassword({ email: email.data, password: pw.data })
  if (error) return 'Daxil olmaq mümkün olmadı. E-poçt ünvanınızı və şifrənizi yoxlayın.'
  const profile = await db.rpc('petal_context')
  if (profile.error || !profile.data) {
    await db.auth.signOut({ scope: 'local' })
    return 'Hesabınıza giriş mümkün deyil. Administratorla əlaqə saxlayın.'
  }
  redirect('/dashboard')
}
export async function logout() {
  const db = await client()
  await db.auth.signOut({ scope: 'local' })
  redirect('/login')
}
