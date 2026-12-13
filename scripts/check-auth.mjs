// Run before the first invitation, while the project should still be empty.
export function checkAuth(settings) {
  if (settings?.disable_signup !== true || settings?.external?.anonymous_users !== false) {
    throw Error('Əvvəlcə Supabase Auth ayarlarında açıq qeydiyyatı və anonim girişi bağlayın.')
  }
  if (settings.external.email !== true) {
    throw Error('Supabase Auth ayarlarında e-poçt və şifrə ilə girişi aktiv edin.')
  }
}

export async function verifyProject(url, publishableKey) {
  const target = new URL(url)
  if (
    target.protocol !== 'https:' &&
    !(target.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname))
  ) {
    throw Error('Supabase üçün HTTPS ünvanı daxil edin.')
  }
  const response = await fetch(new URL('/auth/v1/settings', target), {
    headers: { apikey: publishableKey },
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error('Supabase bağlantısını və açıq API açarını yoxlayın.')
  checkAuth(await response.json())
}
