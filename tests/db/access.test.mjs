import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID as uuid } from 'node:crypto'
import pg from 'pg'
const connectionString = process.env.PETAL_TEST_DATABASE_URL
if (
  !connectionString ||
  !['localhost', '127.0.0.1'].includes(new URL(connectionString).hostname) ||
  process.env.PETAL_TEST_DISPOSABLE !== 'yes'
)
  throw Error('Use a disposable local Supabase test database. See README.')
const pool = new pg.Pool({ connectionString, max: 12 })
after(() => pool.end())
const tag = uuid().slice(0, 8)
async function identity(name) {
  const id = uuid(),
    sid = uuid(),
    email = name + tag + '@test.invalid'
  await pool.query('insert into auth.users(id,email,invited_at) values($1,$2,now())', [id, email])
  await pool.query('insert into auth.sessions(id,user_id,created_at) values($1,$2,now())', [sid, id])
  return { id, sid, name, email }
}
async function as(user, sql, params = []) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    await client.query(user ? 'set local role authenticated' : 'set local role anon')
    await client.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: user?.id, session_id: user?.sid }),
    ])
    const result = await client.query(sql, params)
    await client.query('commit')
    return result.rows[0]?.result
  } catch (e) {
    await client.query('rollback')
    throw e
  } finally {
    client.release()
  }
}
async function org(u, d) {
  if (d.action === 'employee' && !d.revision) {
    const { rows } = await pool.query('select revision from petal.profiles where id=$1', [d.id])
    d = { ...d, revision: rows[0]?.revision }
  }
  return as(u, 'select public.petal_organization($1) result', [d])
}
const context = (u) => as(u, 'select public.petal_context() result')
const owner = await identity('owner')
await pool.query("insert into petal.profiles(id,name,email,role) values ($1,'Owner',$2,'super_admin')", [
  owner.id,
  owner.email,
])
const branch = (name) =>
  org(owner, { action: 'branch', name: name + tag, address: 'Local test', contact: '' })
const a = await branch('A'),
  b = await branch('B')
const manager = await identity('manager'),
  staff = await identity('employee'),
  viewer = await identity('viewer')
function assign(user, role, branches, overrides = {}, active = true, action = 'employee') {
  return { id: user.id, name: user.name, email: user.email, role, branches, overrides, active, action }
}
for (const [user, role, locations] of [
  [manager, 'manager', [a, b]],
  [staff, 'employee', [a]],
  [viewer, 'viewer', [a]],
]) {
  await org(owner, assign(user, role, locations, {}, true, 'invite'))
}
test('default permissions, isolated branches and unprovisioned sessions', async () => {
  await assert.rejects(context(null), /permission denied/)
  assert.equal(await context(await identity('outsider')), null)
  assert.equal((await context(owner)).permissions.length, 12)
  assert.deepEqual((await context(manager)).permissions, [
    'add',
    'archive',
    'create',
    'edit',
    'export',
    'finance',
    'logs',
    'remove',
    'transfer',
    'view',
  ])
  assert.deepEqual((await context(staff)).permissions, ['add', 'remove', 'view'])
  assert.deepEqual((await context(viewer)).permissions, ['view'])
  assert.deepEqual(
    (await context(staff)).branches.map((x) => x.id),
    [a],
  )
  assert.deepEqual(await as(viewer, 'select public.petal_team() result'), [])
  await assert.rejects(org(manager, { action: 'branchStatus', id: b, active: false }), /Access denied/)
  await assert.rejects(
    org(manager, { action: 'settings', name: 'X', timezone: 'UTC', currency: 'USD' }),
    /Access denied/,
  )
  await assert.rejects(as(staff, "update petal.profiles set role='super_admin'"), /permission denied/)
  await assert.rejects(
    as(viewer, 'select public.petal_bootstrap($1,$2) result', [viewer.id, 'Viewer']),
    /permission denied/,
  )
})
test('cannot self-promote or delegate a stronger grant or a different branch', async () => {
  await org(owner, assign(staff, 'employee', [a], { users: true, remove: false }))
  assert.deepEqual((await context(staff)).permissions, ['add', 'users', 'view'])
  await assert.rejects(org(staff, assign(staff, 'super_admin', [])))
  await assert.rejects(org(staff, assign(viewer, 'viewer', [b])))
  await assert.rejects(org(staff, assign(viewer, 'viewer', [a], { finance: true })))
  await assert.rejects(org(staff, assign(owner, 'viewer', [a])))
  await org(staff, assign(viewer, 'viewer', [a], { add: true }))
  assert.ok((await context(viewer)).permissions.includes('add'))
  await org(owner, assign(staff, 'employee', [a]))
  await org(owner, assign(viewer, 'viewer', [a]))
})
test('revocation and reactivation invalidate old sessions', async () => {
  const user = await identity('disable')
  await org(owner, assign(user, 'viewer', [b], {}, true, 'invite'))
  assert.ok(await context(user))
  await org(owner, assign(user, 'viewer', [b], {}, false))
  assert.equal(await context(user), null)
  await org(owner, assign(user, 'viewer', [b]))
  assert.equal(await context(user), null)
})
const catalog = (u, d) => as(u, 'select public.petal_catalog_write($1) result', [d])
const read = (u) => as(u, 'select public.petal_catalog() result')
const inventory = (u, exp = false) => as(u, 'select public.petal_inventory($1) result', [exp])
const category = await catalog(owner, { action: 'category', name: 'Test ' + tag })
const unit = await catalog(owner, { action: 'unit', name: 'Package', symbol: tag })
const product = {
  action: 'product',
  name: 'Rose mask',
  sku: 'RM' + tag,
  category,
  unit,
  brand: 'Petal',
  barcode: '',
  description: '',
  minimum: '4.002',
  cost: '12.5012',
}
const item = await catalog(manager, product)
test('catalog constraints and explicit edit grants keep prices private', async () => {
  await assert.rejects(catalog(owner, { ...product, sku: product.sku.toLowerCase() }), /duplicate/)
  await assert.rejects(catalog(owner, { ...product, id: item, cost: '1.12345' }))
  await assert.rejects(catalog(owner, { ...product, id: item, minimum: '-5' }))
  await assert.rejects(catalog(viewer, { ...product, id: item }))
  await assert.rejects(catalog(staff, { action: 'productStatus', id: item, active: false }))
  const visible = (await read(manager)).products.find((p) => p.id === item)
  assert.equal(visible.cost, '12.5012')
  assert.equal((await read(staff)).products.find((p) => p.id === item).cost, null)
  assert.equal(await as(viewer, 'select count(*)::int result from petal.costs'), 0)
  await org(owner, assign(viewer, 'viewer', [a], { edit: true }))
  await assert.rejects(catalog(viewer, { ...product, id: item, cost: '25' }), /Access denied/)
  await catalog(viewer, { ...product, id: item, cost: undefined, name: 'Rose' })
  await org(owner, assign(viewer, 'viewer', [a]))
})
test('independent minimums, optional inventory and blocked direct edits', async () => {
  await catalog(manager, { action: 'threshold', branch: a, id: item, minimum: '5.5' })
  const rows = (await inventory(manager)).filter((r) => r.product === item)
  assert.equal(rows.length, 2)
  assert.equal(rows.find((r) => r.branch === a).minimum, '5.5000')
  assert.equal(rows.find((r) => r.branch === b).minimum, '4.0020')
  assert.ok((await inventory(staff)).every((r) => r.branch === a && r.value === null))
  assert.deepEqual(await inventory(staff, true), [])
  await assert.rejects(as(owner, 'update petal.balances set quantity=12'), /permission denied/)
  await org(owner, assign(viewer, 'viewer', [a], { view: false }))
  assert.equal(await read(viewer), null)
  assert.deepEqual(await inventory(viewer), [])
  await org(owner, assign(viewer, 'viewer', [a]))
  await catalog(manager, { action: 'productStatus', id: item, active: false })
  assert.ok(!(await inventory(manager)).some((r) => r.product === item))
  await catalog(manager, { action: 'productStatus', id: item, active: true })
})
const movement = (kind, quantity, branch = a, destination) => ({
  action: 'movement',
  kind,
  quantity,
  branch,
  destination,
  product: item,
  note: 'Counted',
  request: uuid(),
})
const post = (u, d) => as(u, 'select public.petal_post($1) result', [d])
const quantity = async (branch) =>
  Number((await inventory(manager)).find((r) => r.product === item && r.branch === branch).quantity)
const history = (u, loc = null) =>
  as(u, 'select public.petal_history($1,null,null,false,1,$2) result', [loc, item])
test('permissions on both branches, reason, immutable unit and stock audit', async () => {
  await assert.rejects(post(viewer, movement('receive', '2')))
  await assert.rejects(post(staff, movement('receive', '2', b)))
  await assert.rejects(post(staff, movement('transfer', '1', a, b)))
  await org(owner, assign(staff, 'employee', [a], { transfer: true }))
  await assert.rejects(post(staff, movement('transfer', '1', a, b)))
  await org(owner, assign(staff, 'employee', [a]))
  for (const k of ['adjust_out', 'adjust_in', 'remove', 'damaged', 'expired'])
    await assert.rejects(post(manager, { ...movement(k, '1'), note: '  ' }), /reason/)
  await post(staff, movement('receive', '10.25'))
  for (const k of ['consume', 'remove', 'damaged', 'expired', 'adjust_out', 'adjust_in', 'return'])
    await post(staff, movement(k, '0.05'))
  assert.equal(await quantity(a), 10.1)
  const different = await catalog(owner, { action: 'unit', name: 'Another unit', symbol: 'U' + tag })
  await assert.rejects(catalog(owner, { ...product, id: item, unit: different }), /must keep/)
  await assert.rejects(
    catalog(owner, { action: 'unit', id: unit, name: 'New', symbol: 'U' + tag }),
    /redefined/,
  )
  await catalog(owner, { ...product, id: item, cost: '8.50' })
  assert.equal((await history(manager))[0].cost, '12.5012')
  assert.ok(
    (await history(staff)).every((m) => m.cost === null && m.currency === null && m.branch === a),
  )
  for (const t of ['movements', 'audit', 'balances', 'historical_costs'])
    await assert.rejects(as(owner, 'delete from petal.' + t), /permission denied/)
  await assert.rejects(
    pool.query('update petal.movements set note=$1 where product=$2', ['oops', item]),
    /immutable/,
  )
  assert.deepEqual(await as(staff, 'select public.petal_activity() result'), [])
  assert.ok(
    (await as(manager, 'select public.petal_activity() result')).some((r) => r.action.includes('Stock')),
  )
})
test('simultaneous duplicate receipt and competing debits', async () => {
  const d = movement('receive', '1.9')
  const replays = await Promise.all(Array.from({ length: 8 }, () => post(manager, d)))
  assert.ok(replays.every((k) => k === d.request))
  assert.equal(await quantity(a), 12)
  await assert.rejects(post(manager, { ...d, quantity: '7' }), /already used/)
  const race = await Promise.allSettled([
    post(staff, movement('consume', '8')),
    post(manager, movement('remove', '8')),
  ])
  assert.equal(race.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(await quantity(a), 4)
})
test('transfers balance, pair both legs, hide the other location and roll back together', async () => {
  await assert.rejects(post(manager, movement('transfer', '7', a, b)), /Insufficient/)
  assert.equal(await quantity(b), 0)
  await post(manager, movement('transfer', '1.5', a, b))
  const [first, second] = await history(manager)
  assert.ok(first.transfer_id && first.transfer_id === second.transfer_id)
  assert.equal(Number(first.delta) + Number(second.delta), 0)
  assert.equal((await history(staff))[0].counterpart, null)
  assert.equal(await quantity(b), 1.5)
  await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      post(manager, movement('transfer', '0.1', i % 2 ? a : b, i % 2 ? b : a)),
    ),
  )
  assert.equal(await quantity(a), 2.5)
  assert.equal(await quantity(b), 1.5)
  assert.equal(
    Number(
      (await pool.query('select sum(delta) as total from petal.movements where product=$1', [item]))
        .rows[0].total,
    ),
    4,
  )
})
const summary = (u, loc = null, since = null, until = null) =>
  as(u, 'select public.petal_dashboard($1,$2,$3) result', [loc, since, until])
test('dashboard aggregates are exact, scoped and date filters leave stock current', async () => {
  const totals = await summary(manager)
  assert.equal(Number(totals.total), 34)
  assert.equal(totals.branches.length, 2)
  assert.equal(Number((await summary(manager, a)).total), 21.25)
  const own = await summary(staff)
  assert.equal(own.total, null)
  assert.equal(own.branches.length, 1)
  assert.ok(own.branches.every((r) => r.value === null))
  assert.ok(own.alerts.every((r) => r.branch === a))
  assert.equal((await summary(staff, b)).branches.length, 0)
  assert.ok(totals.frequent.some((p) => p.product === item))
  const old = await summary(manager, a, '2000-01-01', '2000-01-02')
  assert.equal(Number(old.total), 21.25)
  assert.deepEqual(old.recent, [])
  assert.deepEqual(old.frequent, [])
})
test('CSV receipts are atomic, idempotent, validated and permission gated', async () => {
  const d = {
    action: 'import',
    request: uuid(),
    branch: a,
    rows: [{ sku: product.sku, quantity: '1.255' }],
  }
  await assert.rejects(post(viewer, d))
  await assert.rejects(post(staff, { ...d, branch: b }))
  await assert.rejects(post(manager, { ...d, rows: [...d.rows, ...d.rows] }))
  await assert.rejects(post(manager, { ...d, rows: [...d.rows, { sku: 'zz-missing', quantity: '1' }] }))
  assert.equal(await quantity(a), 2.5)
  await Promise.all([post(staff, d), post(staff, d)])
  assert.equal(await quantity(a), 3.755)
  assert.ok((await inventory(manager, true)).length > 0)
})

const activityAt = (user, location) => as(user, 'select public.petal_activity(1,$1) result', [location])
const movementsAt = (user, productId, location = null) =>
  as(user, 'select public.petal_history($1,null,null,false,1,$2) result', [location, productId])

// Change one permission at a time without replacing the employee's session.
// A denied command is then repeated with the same input so unrelated validation
// failures cannot be mistaken for an access-control decision.
test('explicit permissions gate real operations for a signed-in employee', async (t) => {
  const origin = await branch('Permissions A ')
  const destination = await branch('Permissions B ')
  const base = { ...product, sku: 'Access-' + tag, cost: '2.5000' }
  const id = await catalog(owner, base)
  const entry = (kind, destination) => ({ ...movement(kind, '1', origin, destination), product: id })
  await post(owner, { ...entry('receive'), quantity: '10' })
  const recipient = await identity('recipient')
  await org(owner, assign(recipient, 'viewer', [origin], {}, true, 'invite'))

  async function check(permission, exercise) {
    await t.test(permission, async () => {
      const user = await identity('override-' + permission)
      const locations = [origin, destination]
      await org(owner, assign(user, 'manager', locations, { [permission]: false }, true, 'invite'))
      assert.ok(!(await context(user)).permissions.includes(permission))
      await exercise(user, false)
      await org(owner, assign(user, 'manager', locations, { [permission]: true }))
      assert.ok((await context(user)).permissions.includes(permission))
      await exercise(user, true)
    })
  }
  async function command(permission, run) {
    await check(permission, async (user, allowed) => {
      if (allowed) assert.ok(await run(user))
      else await assert.rejects(run(user), /Access denied|authorized destination/)
    })
  }
  await check('view', async (user, allowed) => {
    assert.equal(
      (await inventory(user)).some((row) => row.product === id),
      allowed,
    )
    assert.equal(Boolean(await read(user)), allowed)
    assert.equal(Boolean(await summary(user)), allowed)
    assert.equal((await movementsAt(user, id)).length > 0, allowed)
    if (!allowed) await assert.rejects(post(user, entry('receive')), /Access denied/)
  })
  for (const [permission, kind, target] of [
    ['add', 'receive'],
    ['remove', 'consume'],
    ['transfer', 'transfer', destination],
  ]) {
    const payload = entry(kind, target)
    await command(permission, (user) => post(user, payload))
  }
  await check('finance', async (user, allowed) => {
    const current = (await read(user)).products.find((p) => p.id === id)
    const expected = allowed ? base.cost : null
    assert.equal(current.cost, expected)
    const events = await movementsAt(user, id)
    assert.ok(events.length && events.every((m) => m.cost === expected))
    const report = (await inventory(user, true)).filter((row) => row.product === id)
    assert.equal(report.length, 2)
    assert.ok(report.every((row) => (row.value !== null) === allowed))
    assert.equal((await summary(user)).total !== null, allowed)
    if (!allowed) await assert.rejects(catalog(user, { ...base, id, cost: '7' }), /Access denied/)
  })
  await check('export', async (user, allowed) => {
    assert.ok((await inventory(user)).some((row) => row.product === id))
    assert.equal(
      (await inventory(user, true)).some((row) => row.product === id),
      allowed,
    )
  })
  await check('logs', async (user, allowed) => {
    assert.equal(
      (await activityAt(user, origin)).some((e) => e.action.startsWith('Stock')),
      allowed,
    )
  })
  await command('create', (user) => catalog(user, { ...base, sku: 'New-' + tag }))
  await command('edit', (user) => catalog(user, { ...base, id, name: 'Renamed mask' }))
  await command('archive', (user) => catalog(user, { action: 'productStatus', id, active: false }))
  await command('branches', (user) =>
    org(user, {
      action: 'branch',
      id: origin,
      name: 'Updated ' + tag,
      address: 'Local test',
      contact: '',
    }),
  )
  await command('users', (user) =>
    org(user, {
      ...assign(recipient, 'viewer', [origin]),
      name: 'Updated employee',
    }),
  )
  assert.equal((await context(recipient)).me.name, 'Updated employee')
})

test('branch reassignment switches visible transfer and audit legs, including archived history', async () => {
  const origin = await branch('Scope A ')
  const destination = await branch('Scope B ')
  const id = await catalog(owner, { ...product, sku: 'Scope-' + tag })
  const user = await identity('scoped-log-reader')
  await org(owner, assign(user, 'manager', [origin], {}, true, 'invite'))
  const entry = (kind, from, to) => ({ ...movement(kind, '1', from, to), product: id })
  await post(owner, { ...entry('receive', origin), quantity: '5' })
  await post(owner, entry('transfer', origin, destination))
  const legs = (await movementsAt(owner, id)).filter((m) => m.transfer_id)
  assert.equal(legs.length, 2)
  for (const [visible, hidden] of [
    [origin, destination],
    [destination, origin],
  ]) {
    await org(owner, assign(user, 'manager', [visible]))
    const own = legs.find((m) => m.branch === visible)
    const other = legs.find((m) => m.branch === hidden)
    assert.deepEqual(await activityAt(user, hidden), [])
    assert.deepEqual(await movementsAt(user, id, hidden), [])
    const audits = await activityAt(user, visible)
    assert.ok(audits.some((e) => e.record_id === own.id))
    assert.ok(audits.every((e) => e.branch === visible && e.record_id !== other.id))
    const transfers = (await movementsAt(user, id)).filter((m) => m.transfer_id)
    assert.equal(transfers.length, 1)
    assert.equal(transfers[0].id, own.id)
    assert.equal(transfers[0].counterpart, null)
    await assert.rejects(post(user, entry('transfer', hidden, visible)))
    await assert.rejects(post(user, entry('transfer', visible, hidden)))
  }
  await org(owner, { action: 'branchStatus', id: destination, active: false })
  assert.deepEqual(await inventory(user, true), [])
  assert.equal((await summary(user)).branches.length, 0)
  assert.equal((await movementsAt(user, id)).length, 1)
  assert.ok((await activityAt(user, destination)).some((e) => e.action === 'Branch archived'))
  await assert.rejects(post(owner, entry('receive', destination)), /unavailable/)
  await assert.rejects(post(owner, entry('transfer', destination, origin)), /unavailable/)
  await assert.rejects(post(owner, entry('transfer', origin, destination)), /unavailable/)
  await org(owner, { action: 'branchStatus', id: destination, active: true })
  assert.equal(Number((await inventory(user)).find((r) => r.product === id).quantity), 1)
  assert.equal((await movementsAt(owner, id)).length, 3)
})
test('a stale edit cannot restore a revoked account or re-grant permissions', async () => {
  const target = await identity('stale')
  await org(owner, assign(target, 'viewer', [a], {}, true, 'invite'))
  const stale = { ...assign(target, 'manager', [a, b]), revision: (await context(target)).me.revision }
  await org(owner, assign(target, 'viewer', [a], {}, false))
  await assert.rejects(org(owner, stale), /Employee changed/)
  assert.equal(await context(target), null)
  await assert.rejects(as(owner, 'select petal.organization($1) result', [stale]), /permission denied/)
})
