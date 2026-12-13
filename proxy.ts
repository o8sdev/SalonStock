import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  if (
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_PUBLISHABLE_KEY &&
    request.cookies.getAll().some((c) => c.name.startsWith('sb-'))
  ) {
    const supabase = createServerClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(items, headers) {
          for (const c of items) request.cookies.set(c.name, c.value)
          response = NextResponse.next({ request })
          for (const c of items)
            response.cookies.set(c.name, c.value, {
              ...c.options,
              httpOnly: true,
              secure: process.env.APP_URL?.startsWith('https://'),
              sameSite: 'lax',
              path: '/',
            })
          for (const [k, v] of Object.entries(headers)) response.headers.set(k, v)
        },
      },
    })
    await supabase.auth.getClaims()
  }
  response.headers.set('Cache-Control', 'private, no-store, max-age=0')
  return response
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'] }
