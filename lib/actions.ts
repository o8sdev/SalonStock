'use server'
import { databaseError, validationError } from './messages'
import { invitations, session } from './session'
import { validation } from './validate'
import { movePermission, reasonRequired, type Permission, type Result } from './model'
const required: Record<keyof typeof validation, Permission | null> = {
  import: 'add',
  movement: 'view',
  product: 'create',
  category: 'create',
  unit: 'create',
  productStatus: 'archive',
  unitStatus: 'archive',
  categoryStatus: 'archive',
  threshold: 'edit',
  branch: 'branches',
  branchStatus: 'branches',
  employee: 'users',
  invite: 'users',
  settings: null,
}
function readable(error: { code: string; message: string }): Result {
  return { error: databaseError(error) }
}
export async function save(action: string, values: Record<string, unknown>): Promise<Result> {
  const { db, context } = await session()
  if (!Object.hasOwn(validation, action)) return { error: 'Əməliyyat tanınmadı.' }
  const key = action as keyof typeof validation
  const result = validation[key].safeParse(values)
  if (!result.success) {
    const issue = result.error.issues[0]
    return { error: validationError(issue) }
  }
  const must =
    required[key] === 'create' && 'id' in result.data && result.data.id ? 'edit' : required[key]
  if (must ? !context.permissions.includes(must) : context.me.role !== 'super_admin')
    return { error: 'Bu əməliyyat üçün icazəniz yoxdur.' }
  const d: Record<string, unknown> = { ...result.data, action }
  if (action === 'import') {
    if (
      !context.permissions.includes('view') ||
      !context.branches.some((b) => b.assigned && b.active && b.id === d.branch)
    )
      return { error: 'Bu əməliyyat üçün icazəniz yoxdur.' }
    const { error } = await db.rpc('petal_post', { d })
    return error ? readable(error) : { ok: true }
  }
  if (action === 'movement') {
    const tx = validation.movement.parse(values)
    const branches = context.branches.filter((b) => b.assigned && b.active).map((b) => b.id)
    if (!context.permissions.includes(movePermission(tx.kind)) || !branches.includes(tx.branch))
      return { error: 'Bu əməliyyat üçün icazəniz yoxdur.' }
    if (
      tx.kind === 'transfer' &&
      (!tx.destination || !branches.includes(tx.destination) || tx.destination === tx.branch)
    )
      return { error: 'İcazəniz olan iki fərqli filial seçin.' }
    if (reasonRequired(tx.kind) && !tx.note) return { error: 'Səbəbi qeyd edin.' }
    const { error } = await db.rpc('petal_post', { d: JSON.parse(JSON.stringify(d)) })
    return error ? readable(error) : { ok: true }
  }
  if (action === 'invite') {
    const pre = await db.rpc('petal_organization', { d: { ...d, action: 'validateInvite' } })
    if (pre.error) return readable(pre.error)
    if (!process.env.SUPABASE_SECRET_KEY)
      return { error: 'Administrator dəvət göndərmək üçün məxfi açarı təyin etməlidir.' }
    const invite = await invitations().inviteUserByEmail(String(d.email))
    if (invite.error)
      return {
        error: 'Dəvət göndərilmədi. E-poçt ünvanını, mövcud hesabları və göndəriş limitini yoxlayın.',
      }
    d.id = invite.data.user.id
  }
  const org = ['invite', 'employee', 'branch', 'settings', 'branchStatus'].includes(action)
  if (
    !org &&
    (!context.permissions.includes('view') ||
      (d.cost !== undefined && !context.permissions.includes('finance')))
  )
    return { error: 'Bu əməliyyat üçün icazəniz yoxdur.' }
  const { error } = await db.rpc(org ? 'petal_organization' : 'petal_catalog_write', { d })
  if (error && action === 'invite')
    return { error: 'Məktub göndərildi, lakin giriş icazəsi verilmədi. Bərpa təlimatına baxın.' }
  return error ? readable(error) : { ok: true }
}
