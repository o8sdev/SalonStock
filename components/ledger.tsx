'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRightLeft, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  dateTime,
  qty,
  sections,
  roles,
  available,
  movePermission,
  kinds,
  reasonRequired,
  type Filter,
  type Context,
  type Catalog,
  type Balance,
  type Kind,
  type Movement,
  type EventRow,
  type Section,
} from '@/lib/model'
import { FormDialog, Field, Heading, Picker, Empty, inputError, DateField } from './common'
import { Button } from './ui/button'

type Props = {
  ctx: Context
  catalog: Catalog
  balances: Balance[]
  productId?: string
  branchId?: string
  transfer?: boolean
}
export function MovementDialog({
  ctx,
  catalog,
  balances,
  productId,
  branchId,
  transfer = false,
}: Props) {
  const options = (Object.keys(kinds) as Kind[]).filter(
    (k) => ctx.permissions.includes(movePermission(k)) && (!transfer || k === 'transfer'),
  )
  const [kind, pick] = useState<Kind>(options[0])
  const locations = available(ctx),
    products = catalog.products.filter((p) => p.active)
  const [src, source] = useState(branchId || (locations.length === 1 ? locations[0].id : '')),
    [dst, destination] = useState(''),
    [item, select] = useState(productId || '')
  const branch = productId ? branchId! : src
  const product = products.find((p) => p.id === item)
  const symbol = catalog.units.find((u) => u.id === product?.unit)?.symbol
  const balance = balances.find((b) => b.product === item && b.branch === branch)
  if (!options.length || !ctx.permissions.includes('view')) return null
  const pair = kind === 'transfer',
    reason = reasonRequired(kind)
  const missing = !products.length
    ? 'Əvvəlcə aktiv məhsul əlavə edin.'
    : !locations.length
      ? 'Əvvəlcə aktiv filiala giriş əldə edin.'
      : pair && locations.length < 2
        ? 'Köçürmə üçün iki aktiv filiala girişiniz olmalıdır.'
        : ''
  const title = transfer ? 'Yeni köçürmə' : 'Hərəkət əlavə et'
  return (
    <FormDialog
      onStart={() => {
        pick(options[0])
        source(branchId || (locations.length === 1 ? locations[0].id : ''))
        destination('')
        select(productId || '')
      }}
      disabled={!!missing}
      title={title}
      action="movement"
      submit={pair ? 'Stoku köçür' : 'Hərəkət əlavə et'}
      trigger={
        productId ? (
          <Button size="sm" variant="outline" aria-label={product?.name + ' üzrə stoku dəyiş'}>
            Dəyiş
          </Button>
        ) : (
          <Button>
            {transfer ? <ArrowRightLeft /> : <Plus />}
            {title}
          </Button>
        )
      }
      danger={['remove', 'damaged', 'expired', 'adjust_out'].includes(kind)}
      prepare={(f) => {
        if (!branch) inputError('Filial seçin.')
        if (pair && (!dst || dst === branch)) inputError('Başqa qəbul edən filial seçin.')
        if (!product) inputError('Məhsul seçin.')
        const quantity = String(f.get('quantity') || '')
          .trim()
          .replace(',', '.')
        if (!/^[0-9]{1,12}([.][0-9]{1,4})?$/.test(quantity) || Number(quantity) <= 0)
          inputError('Sıfırdan böyük miqdar daxil edin. Vergüldən sonra ən çox dörd rəqəm yazın.')
        if (reason && !String(f.get('note') || '').trim()) inputError('Əməliyyatın səbəbini yazın.')
        return {
          branch,
          destination: pair ? dst : undefined,
          kind,
          quantity,
          product: item,
          note: f.get('note'),
        }
      }}
      confirmation={(data) => {
        const from = locations.find((b) => b.id === branch)?.name
        const to = locations.find((b) => b.id === dst)?.name
        const amount = qty(String(data.quantity)) + ' ' + symbol
        if (pair) return [from, to].join(' → ') + ' · ' + product?.name + ' (' + amount + ') köçürülsün?'
        if (reason)
          return (
            [from, kinds[kind], product?.name].join(' · ') +
            '. ' +
            amount +
            ' üçün bu əməliyyat qeydə alınsın?'
          )
        return ''
      }}
    >
      {!transfer && (
        <label>
          Hərəkət növü
          <select value={kind} onChange={(e) => pick(e.target.value as Kind)}>
            {options.map((k) => (
              <option key={k} value={k}>
                {kinds[k]}
              </option>
            ))}
          </select>
        </label>
      )}
      {missing ? (
        <div className="notice">{missing}</div>
      ) : (
        <>
          <Field label={pair ? 'Göndərən filial' : 'Filial'}>
            {productId ? (
              <p className="muted">{locations.find((b) => b.id === branch)?.name}</p>
            ) : (
              <Picker
                label="Filial"
                value={branch}
                onChange={(v) => {
                  source(v)
                  if (dst === v) destination('')
                }}
                items={locations}
              />
            )}
          </Field>
          {pair && (
            <Field label="Qəbul edən filial">
              <Picker
                label="Qəbul edən filial"
                value={dst}
                onChange={destination}
                items={locations.filter((b) => b.id !== branch)}
              />
            </Field>
          )}
          <Field label="Məhsul">
            {productId ? (
              <p className="muted">
                {product?.name} · {product?.sku}
              </p>
            ) : (
              <Picker
                label="Məhsul"
                value={item}
                onChange={select}
                items={products.map((p) => ({
                  id: p.id,
                  name: [p.name, p.sku, p.barcode].filter(Boolean).join(' · '),
                }))}
              />
            )}
          </Field>
          <label>
            Miqdar {symbol && '(' + symbol + ')'}
            <input
              inputMode="decimal"
              placeholder="0"
              required
              name="quantity"
              pattern="[0-9]{1,12}([.,][0-9]{1,4})?"
              title="Müsbət ədəd daxil edin. Vergüldən sonra ən çox dörd rəqəm yazın."
            />
          </label>
          {balance && (
            <p className="muted -mt-3">
              {locations.find((b) => b.id === branch)?.name} · Qalıq {qty(balance.quantity)} {symbol}
            </p>
          )}
          <label>
            {reason ? 'Səbəb (məcburi)' : 'Qeyd (istəyə görə)'}
            <textarea name="note" rows={2} required={reason} maxLength={400} />
          </label>
        </>
      )}
    </FormDialog>
  )
}
export function LogFilters({
  ctx,
  filters,
  page,
  catalog,
}: {
  ctx: Context
  filters: Filter
  page: Section
  catalog?: Catalog
}) {
  const [branch, location] = useState(filters.branch || ''),
    [product, select] = useState(filters.product || '')
  const history = page === 'movements' || page === 'transfers'
  return (
    <form className="filters" action={'/' + page}>
      <Picker
        label="Filiala görə süzgəc"
        name="branch"
        value={branch}
        onChange={location}
        items={page === 'dashboard' ? available(ctx) : ctx.branches.filter((b) => b.assigned)}
        all="Bütün filiallar"
      />
      {history && catalog && (
        <Picker
          label="Məhsula görə süzgəc"
          name="product"
          value={product}
          onChange={select}
          items={catalog.products.map((p) => ({ id: p.id, name: p.name + ' · ' + p.sku }))}
          all="Bütün məhsullar"
        />
      )}
      {page === 'movements' && (
        <select name="kind" defaultValue={filters.kind} aria-label="Hərəkət növü">
          <option value="">Bütün növlər</option>
          {Object.entries(kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      )}
      {page !== 'activity' && (
        <>
          <DateField
            compact
            key={'start' + filters.start}
            label="Başlanğıc"
            name="start"
            value={filters.start}
          />
          <DateField
            compact
            key={'end' + filters.end}
            label="Son tarix"
            name="end"
            value={filters.end}
          />
        </>
      )}
      <Button variant="outline">Tətbiq et</Button>
    </form>
  )
}
const actions: Record<string, string> = {
  'Administrator provisioned': 'Baş administrator hesabı yaradıldı',
  'Company updated': 'Şirkət məlumatları yeniləndi',
  'Employee invited': 'Əməkdaş dəvət edildi',
  'Employee deactivated': 'Əməkdaş hesabı deaktiv edildi',
  'Employee reactivated': 'Əməkdaş hesabı yenidən aktiv edildi',
  'Permissions updated': 'İcazələr yeniləndi',
  'Minimum updated': 'Minimum stok səviyyəsi yeniləndi',
}
for (const [key, noun] of Object.entries({
  Product: 'Məhsul',
  Branch: 'Filial',
  Unit: 'Ölçü vahidi',
  Category: 'Kateqoriya',
})) {
  for (const [event, verb] of Object.entries({
    created: 'yaradıldı',
    updated: 'yeniləndi',
    archived: 'arxivləşdirildi',
    restored: 'bərpa edildi',
  })) {
    actions[key + ' ' + event] = noun + ' ' + verb
  }
}
for (const [key, title] of Object.entries(kinds))
  actions['Stock · ' + key.replaceAll('_', ' ')] = 'Stok · ' + title
function activityLabel(event: EventRow) {
  if (!/^(Employee |Permissions )/.test(event.action)) return event.label
  const i = event.label.lastIndexOf(' · ')
  if (i < 0) return event.label
  const key = event.label.slice(i + 3).replaceAll(' ', '_') as keyof typeof roles
  return Object.hasOwn(roles, key) ? event.label.slice(0, i + 3) + roles[key] : event.label
}
export function Ledger({
  ctx,
  entries,
  page,
  filters,
  catalog,
  balances,
}: {
  ctx: Context
  entries: (Movement | EventRow)[]
  page: Section
  filters: Filter
  catalog?: Catalog
  balances: Balance[]
}) {
  const router = useRouter(),
    n = Number(filters.page || 1)
  const branch = (id: string | null) => ctx.branches.find((b) => b.id === id)?.name || 'Şirkət'
  function go(p: number) {
    const params = new URLSearchParams(window.location.search)
    params.set('page', String(p))
    router.push('/' + page + '?' + params)
  }
  return (
    <>
      <Heading
        title={sections[page]}
        subtitle={
          page === 'activity'
            ? 'Stok, giriş hüquqları və şirkət məlumatlarında dəyişikliklər'
            : page === 'transfers'
              ? 'Hər köçürmənin məxarici və mədaxili eyni kodla qeydə alınır.'
              : 'Stokdakı dəyişikliklər və onları qeydə alan əməkdaşlar'
        }
      >
        {catalog && (
          <MovementDialog
            ctx={ctx}
            catalog={catalog}
            balances={balances}
            transfer={page === 'transfers'}
          />
        )}
      </Heading>
      <section className="panel">
        <LogFilters ctx={ctx} page={page} filters={filters} catalog={catalog} />
        {filters.start && filters.end && filters.start > filters.end ? (
          <p className="problem">Son tarix başlanğıc tarixindən əvvəl ola bilməz.</p>
        ) : !entries.length ? (
          <Empty>Seçilmiş meyarlara uyğun qeyd tapılmadı.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {(page === 'activity'
                    ? ['Əməliyyat', 'Qeyd', 'Filial', 'Əməkdaş', 'Tarix və saat']
                    : [
                        'Məhsul',
                        'Hərəkət',
                        'Filial',
                        'Dəyişiklik',
                        'Qalıq',
                        ...(ctx.permissions.includes('finance') ? ['Vahidin maya dəyəri'] : []),
                        'Əməkdaş',
                        'Tarix və saat',
                        'Qeyd',
                      ]
                  ).map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.slice(0, 50).map((e) =>
                  'action' in e ? (
                    <tr key={e.id}>
                      <td>{actions[e.action] || 'Dəyişiklik'}</td>
                      <td data-col="Qeyd" className="wrap">
                        {activityLabel(e)}
                      </td>
                      <td data-col="Filial">{branch(e.branch)}</td>
                      <td data-col="Əməkdaş">{e.employee}</td>
                      <td data-col="Tarix və saat">{dateTime(ctx, e.created_at)}</td>
                    </tr>
                  ) : (
                    <tr key={e.id}>
                      <td>
                        <strong>{e.product_name}</strong>
                        <div className="muted">{e.sku}</div>
                      </td>
                      <td data-col="Hərəkət">
                        <div>
                          {kinds[e.kind]}{' '}
                          {e.transfer_id && (Number(e.delta) > 0 ? '(mədaxil)' : '(məxaric)')}
                          {e.transfer_id && (
                            <div className="muted" title={e.transfer_id}>
                              #{e.transfer_id.slice(0, 8)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-col="Filial">
                        <div>
                          {branch(e.branch)}
                          {e.counterpart && (
                            <div className="muted">
                              {Number(e.delta) > 0 ? 'Göndərən · ' : 'Qəbul edən · '}
                              {branch(e.counterpart)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-col="Dəyişiklik">
                        <b className={Number(e.delta) > 0 ? 'text-primary' : 'text-destructive'}>
                          {Number(e.delta) > 0 ? '+' : ''}
                          {qty(e.delta)} {e.symbol}
                        </b>
                      </td>
                      <td data-col="Qalıq">{qty(e.after_quantity)}</td>
                      {ctx.permissions.includes('finance') && (
                        <td data-col="Vahidin maya dəyəri">
                          {e.cost && qty(e.cost)} {e.currency}
                        </td>
                      )}
                      <td data-col="Əməkdaş">{e.employee}</td>
                      <td data-col="Tarix və saat">{dateTime(ctx, e.created_at)}</td>
                      <td data-col="Qeyd" className="wrap">
                        {e.note === 'CSV receipt' ? 'CSV üzrə mədaxil' : e.note || '—'}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="spread pager">
          <Button variant="outline" size="sm" disabled={n === 1} onClick={() => go(n - 1)}>
            <ChevronLeft />
            Əvvəlki
          </Button>
          Səhifə {n}
          <Button variant="outline" size="sm" disabled={entries.length <= 50} onClick={() => go(n + 1)}>
            Növbəti
            <ChevronRight />
          </Button>
        </div>
      </section>
    </>
  )
}
