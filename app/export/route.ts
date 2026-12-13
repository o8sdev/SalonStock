import { session } from '@/lib/session'
import { z } from 'zod'
import { csv } from '@/lib/csv'
import { searchMatch, status, statusLabel, qty, type Catalog, type Balance } from '@/lib/model'
export async function GET(req: Request) {
  const { context: ctx, db } = await session()
  if (!ctx.permissions.includes('view') || !ctx.permissions.includes('export'))
    return new Response('İcazəniz yoxdur', { status: 403 })
  const params = z
    .object({
      branch: z.union([z.uuid(), z.literal('')]),
      category: z.union([z.uuid(), z.literal('')]),
      brand: z.string().max(80),
      status: z.enum(['', 'Low stock', 'In stock', 'Out of stock', 'Attention']),
      q: z.string().max(200),
    })
    .safeParse({
      branch: '',
      category: '',
      brand: '',
      status: '',
      q: '',
      ...Object.fromEntries(new URL(req.url).searchParams),
    })
  if (!params.success) return new Response('Filtrləri yoxlayın', { status: 400 })
  const filter = params.data
  if (filter.branch && !ctx.branches.some((b) => b.id === filter.branch && b.assigned && b.active))
    return new Response('İcazəniz yoxdur', { status: 403 })
  const [c, r] = await Promise.all([
    db.rpc('petal_catalog'),
    db.rpc('petal_inventory', { for_export: true }),
  ])
  if (c.error || !c.data || r.error) return new Response('İxrac mümkün olmadı', { status: 503 })
  const catalog: Catalog = c.data
  const finance = ctx.permissions.includes('finance')
  const currency = ctx.company.currency
  const rows = [
    [
      'Filial',
      'SKU',
      'Məhsul',
      'Brend',
      'Barkod',
      'Kateqoriya',
      'Miqdar',
      'Ölçü vahidi',
      'Minimum',
      'Vəziyyət',
      ...(finance ? ['Vahid üzrə alış qiyməti (' + currency + ')', 'Dəyər (' + currency + ')'] : []),
    ],
  ]
  const byId = new Map(catalog.products.map((p) => [p.id, p]))
  for (const row of r.data as Balance[]) {
    const p = byId.get(row.product)
    if (
      !p ||
      (filter.branch && filter.branch !== row.branch) ||
      (filter.category && filter.category !== p.category) ||
      (filter.brand && filter.brand !== p.brand) ||
      (filter.status &&
        (filter.status === 'Attention' ? status(row) === 'In stock' : filter.status !== status(row))) ||
      !searchMatch([p.name, p.brand, p.sku, p.barcode].join(' '), filter.q)
    )
      continue
    rows.push([
      ctx.branches.find((b) => b.id === row.branch)?.name || '',
      p.sku,
      p.name,
      p.brand,
      p.barcode || '',
      catalog.categories.find((g) => g.id === p.category)?.name || '',
      qty(row.quantity),
      catalog.units.find((u) => u.id === p.unit)?.symbol || '',
      qty(row.minimum),
      statusLabel(status(row)),
      ...(finance ? [p.cost ? qty(p.cost) : '', row.value ? qty(row.value) : ''] : []),
    ])
  }
  return new Response(csv(rows), {
    headers: {
      'Content-Disposition': 'attachment; filename="petal-stok.csv"',
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  })
}
