import { z } from 'zod'
import { session } from '@/lib/session'
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { db, context } = await session()
  const { id } = await params
  if (!z.uuid().safeParse(id).success || !context.permissions.includes('view'))
    return new Response(null, { status: 404 })
  const { data, error } = await db.rpc('petal_image', { product_id: id })
  if (!data || error) return new Response(null, { status: 404 })
  return new Response(Buffer.from(data, 'base64'), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'private,no-store',
      'Content-Security-Policy': "default-src 'none'",
    },
  })
}
