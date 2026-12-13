'use client'
import { useState } from 'react'
import { ImportDialog } from './import'
import {
  Download,
  Plus,
  Pencil,
  Archive,
  ArchiveRestore,
  SlidersHorizontal,
  ArrowDownAZ,
  ArrowUpAZ,
} from 'lucide-react'
import {
  compareAz,
  comparePrices,
  searchMatch as match,
  available,
  qty,
  money,
  status,
  statusLabel,
  sections,
  type Catalog,
  type Balance,
  type Context,
  type Group,
  type Product,
  type Section,
} from '@/lib/model'
import { Heading, Picker, Field, FormDialog, Status, inputError } from './common'
import { MovementDialog } from './ledger'
import { FileField, Grid, ProductName, SearchBox } from './table'
import { Button } from './ui/button'

function GroupEditor({ unit, g }: { unit: boolean; g?: Group }) {
  const add = unit ? 'Ölçü vahidi əlavə et' : 'Kateqoriya əlavə et'
  const edit = unit ? 'Ölçü vahidini redaktə et' : 'Kateqoriyanı redaktə et'
  return (
    <FormDialog
      action={unit ? 'unit' : 'category'}
      defaults={{ id: g?.id }}
      title={g ? edit : add}
      submit={g ? 'Dəyişiklikləri yadda saxla' : add}
      trigger={
        g ? (
          <Button variant="outline" size="sm">
            <Pencil />
            Redaktə et
          </Button>
        ) : (
          <Button>
            <Plus />
            {add}
          </Button>
        )
      }
    >
      <label>
        Ad
        <input required name="name" defaultValue={g?.name} maxLength={80} />
      </label>
      {unit && (
        <label>
          Qısa işarə
          <input
            required
            name="symbol"
            defaultValue={g && 'symbol' in g ? String(g.symbol) : ''}
            maxLength={12}
            placeholder="Məsələn, ml"
          />
        </label>
      )}
    </FormDialog>
  )
}
function Toggle({ type, item }: { type: string; item: Group }) {
  const verb = item.active ? 'Arxivlə' : 'Bərpa et'
  const target = type === 'product' ? 'Məhsulu' : type === 'unit' ? 'Ölçü vahidini' : 'Kateqoriyanı'
  return (
    <FormDialog
      action={type + 'Status'}
      defaults={{ id: item.id, active: !item.active }}
      title={target + (item.active ? ' arxivlə' : ' bərpa et')}
      danger={item.active}
      submit={verb}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          title={item.name + ' · ' + verb}
          aria-label={item.name + ' · ' + verb}
        >
          {item.active ? <Archive /> : <ArchiveRestore />}
        </Button>
      }
    >
      <p>
        «<strong>{item.name}</strong>»{' '}
        {item.active ? 'arxivlənsin? Artıq seçim siyahılarında görünməyəcək.' : 'bərpa edilsin?'}{' '}
        Əməliyyat tarixçəsi saxlanılacaq.
      </p>
    </FormDialog>
  )
}
async function compress(file: File) {
  if (file.size > 8000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    inputError('Ölçüsü 8 MB-dan kiçik olan JPG, PNG və ya WebP faylı seçin.')
  const image = await createImageBitmap(file).catch(() => inputError('Şəkli açmaq mümkün olmadı.'))
  const ratio = Math.min(1, 600 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * ratio))
  canvas.height = Math.max(1, Math.round(image.height * ratio))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.82).split(',')[1]
}
export function ProductEditor({ ctx, catalog, p }: { ctx: Context; catalog: Catalog; p?: Product }) {
  const [category, setCategory] = useState(p?.category || ''),
    [unit, setUnit] = useState(p?.unit || '')
  return (
    <FormDialog
      onStart={() => {
        setCategory(p?.category || '')
        setUnit(p?.unit || '')
      }}
      title={p ? 'Məhsulu redaktə et' : 'Məhsul əlavə et'}
      wide
      action="product"
      submit={p ? 'Dəyişiklikləri yadda saxla' : 'Məhsul yarat'}
      trigger={
        p ? (
          <Button size="sm" variant="outline">
            <Pencil />
            Redaktə et
          </Button>
        ) : (
          <Button>
            <Plus />
            Məhsul əlavə et
          </Button>
        )
      }
      prepare={async (f) => {
        const file = f.get('file') as File
        f.delete('file')
        return {
          ...Object.fromEntries(f),
          id: p?.id,
          image: file.size ? await compress(file) : f.has('remove') ? '' : undefined,
        }
      }}
    >
      <label>
        Məhsulun adı
        <input required name="name" defaultValue={p?.name} maxLength={100} />
      </label>
      <div className="pair">
        <label>
          SKU
          <input required name="sku" defaultValue={p?.sku} maxLength={64} />
        </label>
        <label>
          Barkod (istəyə bağlı)
          <input name="barcode" defaultValue={p?.barcode} maxLength={64} />
        </label>
        <label>
          Brend
          <input name="brand" maxLength={80} defaultValue={p?.brand} />
        </label>
        <Field label="Kateqoriya">
          <Picker
            label="Kateqoriya"
            name="category"
            value={category}
            onChange={setCategory}
            items={catalog.categories.filter((i) => i.active || i.id === p?.category)}
          />
        </Field>
        <Field label="Ölçü vahidi">
          <Picker
            label="Ölçü vahidi"
            name="unit"
            value={unit}
            onChange={setUnit}
            items={catalog.units
              .filter((i) => i.active || i.id === p?.unit)
              .map((i) => ({ ...i, name: i.name + ' · ' + i.symbol }))}
          />
        </Field>
        <label>
          Standart minimum stok
          <input required name="minimum" inputMode="decimal" defaultValue={qty(p?.minimum || '0')} />
        </label>
        {ctx.permissions.includes('finance') && (
          <label>
            Vahidin alış qiyməti ({ctx.company.currency})
            <input name="cost" inputMode="decimal" required defaultValue={qty(p?.cost || '0')} />
          </label>
        )}
      </div>
      {!catalog.categories.some((c) => c.active) && !p && (
        <p className="notice">Əvvəlcə «Kateqoriyalar» bölməsində kateqoriya yaradın.</p>
      )}
      <label>
        Təsvir
        <textarea rows={2} name="description" maxLength={600} defaultValue={p?.description} />
      </label>
      <FileField
        label="Məhsulun şəkli (istəyə bağlı)"
        accept="image/png,image/jpeg,image/webp"
        name="file"
      />
      {p?.photo && (
        <label className="flex items-center gap-2">
          <input type="checkbox" name="remove" />
          Mövcud şəkli sil
        </label>
      )}
    </FormDialog>
  )
}

export function CatalogPage({
  ctx,
  page,
  catalog,
  balances,
  initial = {},
}: {
  ctx: Context
  page: Section
  catalog: Catalog
  balances: Balance[]
  initial?: { branch?: string; status?: string }
}) {
  const { products, categories, units } = catalog,
    can = ctx.permissions.includes.bind(ctx.permissions)
  const [q, search] = useState(''),
    [category, cat] = useState(''),
    [brand, pickBrand] = useState(''),
    [branch, location] = useState(initial.branch || ''),
    [filter, change] = useState(initial.status || ''),
    [sort, order] = useState('name'),
    [reverse, toggle] = useState(false)
  const unitPage = page === 'units',
    inventory = page === 'inventory',
    finance = can('finance')
  const groups = unitPage ? units : categories
  const grouped = page === 'categories' || unitPage
  const branches = available(ctx)
  const byId = new Map(products.map((p) => [p.id, p]))
  const unit = (p: Product) => units.find((u) => u.id === p.unit)?.symbol
  const categoryName = (p: Product) => categories.find((c) => c.id === p.category)?.name
  const searchMatch = (text: string) => match(text, q)
  const matches = (p: Product) =>
    (!category || category === p.category) &&
    (!brand || brand === p.brand) &&
    searchMatch([p.name, p.brand, p.sku, p.barcode].join(' '))
  const filtered = products
    .filter((p) => matches(p) && (!filter || (filter === 'active') === p.active))
    .sort(
      (a, b) =>
        (reverse ? -1 : 1) *
        (sort === 'cost'
          ? comparePrices(a.cost, b.cost)
          : compareAz(String(a[sort as keyof Product]), String(b[sort as keyof Product]))),
    )
  const rows = balances.filter(
    (r) =>
      byId.has(r.product) &&
      matches(byId.get(r.product)!) &&
      (!branch || r.branch === branch) &&
      (!filter || (filter === 'Attention' ? status(r) !== 'In stock' : status(r) === filter)),
  )
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))]
    .sort(compareAz)
    .map((name) => ({ id: name, name }))
  const title = sections[page]
  const key = [q, category, brand, branch, filter, sort, reverse].join('-')
  return (
    <>
      <Heading
        title={title}
        subtitle={
          inventory
            ? 'Filiallar üzrə stok qalıqları və minimum stok hədləri'
            : grouped
              ? unitPage
                ? 'Bütün filiallarda istifadə olunan ölçü vahidləri'
                : 'Bütün filiallar üçün məhsul kateqoriyaları'
              : 'Bütün filiallar üçün vahid məhsul kataloqu'
        }
      >
        {inventory && can('export') && (
          <Button asChild variant="outline">
            <a
              download
              href={'/export?' + new URLSearchParams({ branch, category, brand, q, status: filter })}
            >
              <Download />
              İxrac et
            </a>
          </Button>
        )}
        {inventory && can('add') && <ImportDialog ctx={ctx} branchId={branch} />}
        {inventory && (
          <MovementDialog ctx={ctx} catalog={catalog} balances={balances} branchId={branch} />
        )}
        {!inventory &&
          can('create') &&
          (grouped ? <GroupEditor unit={unitPage} /> : <ProductEditor ctx={ctx} catalog={catalog} />)}
      </Heading>
      <section className="panel">
        <div className="filters">
          <SearchBox
            value={q}
            set={search}
            placeholder={grouped ? 'Ada görə axtar' : 'Məhsul, SKU və ya barkod axtar'}
          />
          {inventory && (
            <Picker
              label="Filial"
              items={branches}
              value={branch}
              onChange={location}
              all="Bütün filiallar"
            />
          )}
          {!grouped && (
            <>
              <Picker
                label="Kateqoriya"
                items={categories}
                value={category}
                onChange={cat}
                all="Bütün kateqoriyalar"
              />
              <Picker
                label="Brend"
                items={brands}
                value={brand}
                onChange={pickBrand}
                all="Bütün brendlər"
              />
            </>
          )}
          <select aria-label="Status" value={filter} onChange={(e) => change(e.target.value)}>
            <option value="">Bütün statuslar</option>
            {inventory ? (
              ['In stock', 'Low stock', 'Out of stock', 'Attention'].map((k) => (
                <option key={k} value={k}>
                  {statusLabel(k)}
                </option>
              ))
            ) : (
              <>
                <option value="active">Aktiv</option>
                <option value="archived">Arxivdə</option>
              </>
            )}
          </select>
          {page === 'products' && (
            <div className="flex gap-1">
              <select aria-label="Sıralama meyarı" value={sort} onChange={(e) => order(e.target.value)}>
                <option value="name">Ad</option>
                <option value="sku">SKU</option>
                <option value="brand">Brend</option>
                {finance && <option value="cost">Alış qiyməti</option>}
                <option value="updated_at">Yenilənmə tarixi</option>
              </select>
              <Button
                aria-label="Sıralama istiqamətini dəyiş"
                size="icon"
                variant="outline"
                onClick={() => toggle(!reverse)}
              >
                {reverse ? <ArrowUpAZ /> : <ArrowDownAZ />}
              </Button>
            </div>
          )}
        </div>
        {grouped ? (
          <Grid
            key={key}
            rows={groups.filter(
              (g) => searchMatch(g.name) && (!filter || (filter === 'active') === g.active),
            )}
            heads={['Ad', 'Məhsul sayı', 'Status', 'Əməliyyatlar']}
            rowKey={(g) => g.id}
            cells={(g) => [
              <strong key="name">
                {g.name}
                {'symbol' in g ? ' · ' + g.symbol : ''}
              </strong>,
              products.filter((p) => p[unitPage ? 'unit' : 'category'] === g.id).length,
              <Status key="status" active={g.active} />,
              <div className="actions" key="actions">
                {can('edit') && <GroupEditor unit={unitPage} g={g} />}
                {can('archive') && <Toggle type={unitPage ? 'unit' : 'category'} item={g} />}
              </div>,
            ]}
          />
        ) : inventory ? (
          <Grid
            key={key}
            rows={rows}
            rowKey={(r) => r.branch + r.product}
            heads={[
              'Məhsul',
              'Filial',
              'Qalıq',
              'Minimum',
              'Status',
              ...(finance ? ['Dəyər'] : []),
              'Əməliyyatlar',
            ]}
            cells={(r) => {
              const p = byId.get(r.product)!,
                place = branches.find((b) => b.id === r.branch)?.name
              return [
                <ProductName key="name" p={p} />,
                place,
                <strong key="qty">
                  {qty(r.quantity)} {unit(p)}
                </strong>,
                qty(r.minimum),
                <span
                  key="status"
                  className={
                    'badge ' +
                    (status(r) === 'Low stock' ? 'gold' : status(r) === 'Out of stock' ? 'red' : '')
                  }
                >
                  {statusLabel(status(r))}
                </span>,
                ...(finance ? [money(r.value!, ctx.company.currency)] : []),
                <div key="actions" className="actions">
                  <MovementDialog
                    ctx={ctx}
                    catalog={catalog}
                    balances={balances}
                    branchId={r.branch}
                    productId={p.id}
                  />
                  {can('edit') && (
                    <FormDialog
                      title="Filial üzrə minimum stok"
                      action="threshold"
                      defaults={{ id: p.id, branch: r.branch }}
                      trigger={
                        <Button
                          aria-label={p.name + ' · Minimum stoku təyin et'}
                          title="Minimum stoku təyin et"
                          size="icon-sm"
                          variant="ghost"
                        >
                          <SlidersHorizontal />
                        </Button>
                      }
                    >
                      <p>
                        {p.name} · {place}
                      </p>
                      <label>
                        Minimum stok ({unit(p)})
                        <input
                          name="minimum"
                          inputMode="decimal"
                          placeholder={qty(p.minimum)}
                          defaultValue={r.custom ? qty(r.minimum) : ''}
                        />
                      </label>
                      <p className="muted">
                        Məhsulun standart həddini ({qty(p.minimum)} {unit(p)}) saxlamaq üçün bu xananı
                        boş buraxın.
                      </p>
                    </FormDialog>
                  )}
                </div>,
              ]
            }}
          />
        ) : (
          <Grid
            key={key}
            rows={filtered}
            rowKey={(p) => p.id}
            heads={[
              'Məhsul',
              'Kateqoriya',
              'Ölçü vahidi',
              'Minimum',
              ...(finance ? ['Alış qiyməti'] : []),
              'Status',
              'Əməliyyatlar',
            ]}
            cells={(p) => [
              <ProductName key="name" p={p} />,
              categoryName(p),
              unit(p),
              qty(p.minimum),
              ...(finance ? [qty(p.cost!) + ' ' + ctx.company.currency] : []),
              <Status key="status" active={p.active} />,
              <div key="actions" className="actions">
                {can('edit') && <ProductEditor ctx={ctx} catalog={catalog} p={p} />}
                {can('archive') && <Toggle type="product" item={p} />}
              </div>,
            ]}
          />
        )}
      </section>
    </>
  )
}
