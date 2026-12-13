import { Dashboard } from '@/components/dashboard'
import { Ledger } from '@/components/ledger'
import { readFilters } from '@/lib/filters'
import { notFound, redirect } from 'next/navigation'
import { session } from '@/lib/session'
import { allowed, sections, type Section } from '@/lib/model'
import { CatalogPage } from '@/components/catalog'
import { Shell } from '@/components/shell'
import { Branches, Users, Settings } from '@/components/organization'
export const dynamic = 'force-dynamic'
type Props = {
  searchParams: Promise<Record<string, string | string[]>>
  params: Promise<{ section: string }>
}
export async function generateMetadata({ params }: Props) {
  const { section } = await params
  return { title: Object.hasOwn(sections, section) ? sections[section as Section] : 'Stok' }
}
export default async function Workspace({ params, searchParams }: Props) {
  const page = (await params).section as Section
  if (!Object.hasOwn(sections, page)) notFound()
  const { db, context: ctx } = await session()
  if (!allowed(page, ctx.permissions)) redirect('/dashboard')
  const filters = readFilters(await searchParams)
  let content
  if (page === 'activity' || page === 'movements' || page === 'transfers') {
    const args = { location: filters.branch || null, page_no: Number(filters.page || '1') }
    const [log, catalog, stock] = await Promise.all([
      page === 'activity'
        ? db.rpc('petal_activity', args)
        : db.rpc('petal_history', {
            ...args,
            transfers_only: page === 'transfers',
            since_date: filters.start || null,
            until_date: filters.end || null,
            product_id: filters.product || null,
            movement_kind: filters.kind || null,
          }),
      page === 'activity' ? null : db.rpc('petal_catalog'),
      page === 'activity' ? null : db.rpc('petal_inventory'),
    ])
    if (log.error || stock?.error || catalog?.error) throw Error('Tarixçə yüklənmədi')
    content = (
      <Ledger
        ctx={ctx}
        filters={filters}
        page={page}
        entries={log.data}
        catalog={catalog?.data}
        balances={stock?.data || []}
      />
    )
  }
  if (['inventory', 'products', 'categories', 'units'].includes(page)) {
    const [catalog, stock] = await Promise.all([
      db.rpc('petal_catalog'),
      page === 'inventory' ? db.rpc('petal_inventory') : null,
    ])
    if (!catalog.data || stock?.error) throw Error('Kataloq yüklənmədi')
    content = (
      <CatalogPage
        initial={filters}
        page={page}
        ctx={ctx}
        catalog={catalog.data}
        balances={stock?.data || []}
      />
    )
  }
  if (page === 'branches') content = <Branches ctx={ctx} />
  if (page === 'settings') content = <Settings ctx={ctx} />
  if (page === 'users') {
    const { data, error } = await db.rpc('petal_team')
    if (error) throw Error('Əməkdaşların siyahısı yüklənmədi')
    content = <Users team={data} ctx={ctx} />
  }
  if (page === 'dashboard') {
    if (!ctx.permissions.includes('view'))
      content = (
        <section className="panel p-6">
          <h1>{ctx.company.name}</h1>
          <p>Stoka baxmaq üçün icazəniz yoxdur. Administratorla əlaqə saxlayın.</p>
        </section>
      )
    else {
      const [dashboard, catalog, stock] = await Promise.all([
        db.rpc('petal_dashboard', {
          location: filters.branch || null,
          since_date: filters.start || null,
          until_date: filters.end || null,
        }),
        db.rpc('petal_catalog'),
        db.rpc('petal_inventory'),
      ])
      if (!dashboard.data || !catalog.data || stock.error) throw Error('İcmal yüklənmədi')
      content = (
        <Dashboard
          today={new Date().toISOString()}
          summary={dashboard.data}
          ctx={ctx}
          filters={filters}
          catalog={catalog.data}
          balances={stock.data}
        />
      )
    }
  }
  return (
    <Shell page={page} ctx={ctx}>
      {content}
    </Shell>
  )
}
