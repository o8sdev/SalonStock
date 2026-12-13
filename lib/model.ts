import Decimal from 'decimal.js'
export const roles = {
  super_admin: 'Baş administrator',
  manager: 'Filial müdiri',
  employee: 'Əməkdaş',
  viewer: 'Müşahidəçi',
}
export const capabilities = {
  view: 'Stoka baxmaq',
  add: 'Stoka əlavə etmək',
  remove: 'Stokdan çıxmaq',
  transfer: 'Filiallar arasında köçürmək',
  create: 'Məhsul yaratmaq',
  edit: 'Məhsulları redaktə etmək',
  archive: 'Məhsulları arxivləşdirmək',
  finance: 'Maliyyə məlumatlarına baxmaq',
  branches: 'Filialları idarə etmək',
  users: 'İstifadəçiləri idarə etmək',
  logs: 'Əməliyyat tarixçəsinə baxmaq',
  export: 'Hesabatları ixrac etmək',
}
export type Role = keyof typeof roles
export type Permission = keyof typeof capabilities
export type Named = { id: string; name: string }
export type Employee = Named & {
  revision: number
  role: Role
  email: string
  active: boolean
  branches: string[]
  overrides: Partial<Record<Permission, boolean>>
}
export type Branch = Named & { address: string; contact: string; active: boolean; assigned: boolean }
export type Context = {
  me: Omit<Employee, 'branches'>
  permissions: Permission[]
  branches: Branch[]
  company: { name: string; currency: string; timezone: string }
}
export type Result = { error?: string; ok?: boolean }
export const available = (ctx: Context) => ctx.branches.filter((b) => b.active && b.assigned)
export const sections = {
  dashboard: 'İcmal',
  inventory: 'Stok',
  movements: 'Stok hərəkətləri',
  transfers: 'Filiallararası köçürmələr',
  products: 'Məhsullar',
  categories: 'Kateqoriyalar',
  units: 'Ölçü vahidləri',
  branches: 'Filiallar',
  users: 'İstifadəçilər və icazələr',
  activity: 'Əməliyyat tarixçəsi',
  settings: 'Ayarlar',
}
export type Section = keyof typeof sections
export function allowed(s: Section, p: Permission[]) {
  if (s === 'activity') return p.includes('logs')
  if (['movements', 'transfers', 'inventory', 'products', 'categories', 'units'].includes(s))
    return p.includes('view')
  if (s === 'users') return p.includes('users')
  return true
}
export type Group = Named & { active: boolean }
export type Unit = Group & { symbol: string }
export type Product = Group & {
  sku: string
  barcode: string
  brand: string
  category: string
  unit: string
  cost: string | null
  description: string
  minimum: string
  photo: boolean
  created_at: string
  updated_at: string
}
export type Catalog = { products: Product[]; categories: Group[]; units: Unit[] }
export type Balance = {
  product: string
  branch: string
  quantity: string
  minimum: string
  custom: boolean
  value: string | null
}
export const qty = (q: string) =>
  q.includes('.') ? q.replace(/0+$/, '').replace(/\.$/, '').replace('.', ',') : q
// Some mobile WebViews omit Azerbaijani ICU data. Render the same text on the server and client.
export function money(n: string, c: string) {
  const [whole, fraction] = new Decimal(n).toFixed(2).split('.')
  return (
    whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + fraction + '\u00a0' + (c === 'AZN' ? '₼' : c)
  )
}
export function comparePrices(a: string | null, b: string | null) {
  return new Decimal(a || '0').cmp(b || '0')
}
const alphabet = ' a b c ç d e ə f g ğ h x ı i j k q l m n o ö p r s ş t u ü v y z'.replaceAll(' ', '')
function sortKey(text: string) {
  return text
    .normalize('NFC')
    .replaceAll('İ', 'i')
    .replaceAll('I', 'ı')
    .toLowerCase()
    .replace(/[a-zçşöüğıə]/g, (c) => {
      const rank = alphabet.indexOf(c)
      return rank < 0 ? c : String.fromCharCode(97 + rank)
    })
    .replace(/[0-9]+/g, (n) => n.padStart(20, '0'))
}
export function compareAz(a: string, b: string) {
  const left = sortKey(a),
    right = sortKey(b)
  return left === right ? 0 : left < right ? -1 : 1
}
export function status(row: Balance) {
  return new Decimal(row.quantity).isZero()
    ? 'Out of stock'
    : new Decimal(row.quantity).lte(row.minimum)
      ? 'Low stock'
      : 'In stock'
}
const statusNames: Record<string, string> = {
  'In stock': 'Stokda var',
  'Low stock': 'Az qalıb',
  'Out of stock': 'Tükənib',
  Attention: 'Azalan və tükənən',
}
export const statusLabel = (name: string) => statusNames[name] ?? 'Hamısı'
export const kinds = {
  receive: 'Stoka qəbul',
  consume: 'Sərfiyyat',
  remove: 'Stokdan silinmə',
  return: 'Stoka qaytarma',
  damaged: 'Zədələnmə',
  expired: 'İstifadə müddəti bitib',
  adjust_in: 'Düzəliş (+)',
  adjust_out: 'Düzəliş (−)',
  transfer: 'Köçürmə',
}
export type Kind = keyof typeof kinds
export const movePermission = (kind: Kind): Permission =>
  kind === 'transfer' ? 'transfer' : ['receive', 'return', 'adjust_in'].includes(kind) ? 'add' : 'remove'
export const reasonRequired = (kind: Kind) =>
  ['damaged', 'expired', 'adjust_in', 'adjust_out', 'remove'].includes(kind)
export type Movement = {
  id: string
  kind: Kind
  product_name: string
  employee: string
  branch: string
  counterpart: string | null
  transfer_id: string | null
  sku: string
  symbol: string
  delta: string
  after_quantity: string
  created_at: string
  note: string
  cost: string | null
  currency: string | null
}
export type EventRow = {
  id: string
  action: string
  employee: string
  branch: string | null
  record_id: string
  label: string
  created_at: string
}
const calendar = new Map<string, Intl.DateTimeFormat>()
function localParts(zone: string, stamp: string) {
  if (!calendar.has(zone))
    calendar.set(
      zone,
      new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
    )
  return Object.fromEntries(
    calendar
      .get(zone)!
      .formatToParts(new Date(stamp))
      .map((p) => [p.type, p.value]),
  )
}
const months = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avqust',
  'sentyabr',
  'oktyabr',
  'noyabr',
  'dekabr',
]
const days = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə']
export function localToday(zone: string, stamp: string) {
  const { year, month, day } = localParts(zone, stamp)
  const weekday = new Date(Date.UTC(+year, +month - 1, +day)).getUTCDay()
  return days[weekday] + ', ' + Number(day) + ' ' + months[+month - 1] + ' ' + year
}
export function dateTime(ctx: Context, stamp: string, compact = false) {
  const { year, month, day, hour, minute } = localParts(ctx.company.timezone, stamp)
  return (
    Number(day) +
    ' ' +
    months[+month - 1].slice(0, 3) +
    (compact ? '' : ' ' + year) +
    ', ' +
    hour +
    ':' +
    minute
  )
}
export type Filter = {
  branch?: string
  start?: string
  end?: string
  product?: string
  kind?: string
  page?: string
  status?: string
}

export function searchMatch(text: string, q: string) {
  return (
    text.toLocaleLowerCase('az-AZ').includes(q.trim().toLocaleLowerCase('az-AZ')) ||
    text.toLowerCase().includes(q.trim().toLowerCase())
  )
}
