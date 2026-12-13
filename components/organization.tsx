'use client'
import { useState } from 'react'
import { Plus, Pencil, Archive, ArchiveRestore, MapPin, UserPlus, Store } from 'lucide-react'
import { capabilities, roles, type Context, type Branch, type Employee, type Role } from '@/lib/model'
import { FormDialog, Heading, Empty, Picker, Field, Status } from './common'
import { Button } from './ui/button'

function EditBranch({ b }: { b?: Branch }) {
  return (
    <FormDialog
      trigger={
        b ? (
          <Button variant="outline" size="sm">
            <Pencil />
            Redaktə et
          </Button>
        ) : (
          <Button>
            <Plus />
            Filial əlavə et
          </Button>
        )
      }
      title={b ? 'Filialı redaktə et' : 'Filial əlavə et'}
      action="branch"
      defaults={{ id: b?.id }}
      submit={b ? 'Dəyişiklikləri yadda saxla' : 'Filial yarat'}
    >
      <label>
        Filialın adı
        <input name="name" defaultValue={b?.name} required maxLength={80} />
      </label>
      <label>
        Ünvan
        <input name="address" required defaultValue={b?.address} maxLength={220} />
      </label>
      <label>
        Əlaqə məlumatları (istəyə bağlı)
        <input name="contact" defaultValue={b?.contact} maxLength={150} />
      </label>
    </FormDialog>
  )
}
export function Branches({ ctx }: { ctx: Context }) {
  const edit = ctx.permissions.includes('branches')
  return (
    <>
      <Heading title="Filiallar" subtitle="Filialların ünvanları və əlaqə məlumatları">
        {edit && <EditBranch />}
      </Heading>
      {ctx.branches.length ? (
        <div className="cards">
          {ctx.branches.map((b) => (
            <section className="panel p-5" key={b.id}>
              <div className="spread">
                <span className="tile">
                  <Store size={20} />
                </span>
                <Status active={b.active} />
              </div>
              <h2 className="mt-5">{b.name}</h2>
              <p className="muted flex gap-1 mt-1">
                <MapPin size={15} />
                {b.address}
              </p>
              <p className="muted mt-1">{b.contact}</p>
              {edit && (
                <div className="flex pt-5 gap-2">
                  <EditBranch b={b} />
                  <FormDialog
                    action="branchStatus"
                    title={b.active ? 'Filialı arxivlə' : 'Filialı bərpa et'}
                    danger={b.active}
                    defaults={{ id: b.id, active: !b.active }}
                    submit={b.active ? 'Arxivlə' : 'Bərpa et'}
                    trigger={
                      <Button variant="ghost" size="sm">
                        {b.active ? (
                          <>
                            <Archive />
                            Arxivlə
                          </>
                        ) : (
                          <>
                            <ArchiveRestore />
                            Bərpa et
                          </>
                        )}
                      </Button>
                    }
                  >
                    <p>
                      «<strong>{b.name}</strong>» filialında stok əməliyyatları{' '}
                      {b.active ? 'dayandırılsın' : 'bərpa edilsin'}? Stok qalıqları və əməliyyat
                      tarixçəsi saxlanılacaq.
                    </p>
                  </FormDialog>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <Empty>Göstəriləcək filial yoxdur.</Empty>
      )}
    </>
  )
}
function EditEmployee({ ctx, user }: { ctx: Context; user?: Employee }) {
  const [role, setRole] = useState<Role>(user?.role || 'employee')
  const root = ctx.me.role === 'super_admin'
  return (
    <FormDialog
      onStart={() => setRole(user?.role || 'employee')}
      title={user ? 'İstifadəçini redaktə et' : 'İstifadəçi dəvət et'}
      trigger={
        user ? (
          <Button size="sm" variant="outline">
            İdarə et
          </Button>
        ) : (
          <Button>
            <UserPlus />
            İstifadəçi dəvət et
          </Button>
        )
      }
      action={user ? 'employee' : 'invite'}
      wide
      submit={user ? 'İcazələri yadda saxla' : 'Dəvət göndər'}
      prepare={(f) => ({
        id: user?.id,
        revision: user?.revision,
        email: f.get('email'),
        role,
        name: f.get('name'),
        active: user?.active ?? true,
        branches: f.getAll('branchIds'),
        overrides: Object.fromEntries(
          Object.keys(capabilities)
            .filter((k) => f.get(k))
            .map((k) => [k, f.get(k) === 'yes']),
        ),
      })}
    >
      <div className="pair">
        <label>
          Ad və soyad
          <input required name="name" defaultValue={user?.name} maxLength={80} />
        </label>
        <label>
          İş e-poçtu
          <input type="email" required disabled={!!user} name="email" defaultValue={user?.email} />
        </label>
      </div>
      <label>
        Rol
        <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {Object.entries(roles)
            .filter(([r]) => root || ['employee', 'viewer'].includes(r))
            .map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
        </select>
      </label>
      {role === 'super_admin' ? (
        <p className="notice">
          Bütün filialları, istifadəçiləri və şirkət parametrlərini idarə etmək üçün tam səlahiyyət.
        </p>
      ) : (
        <>
          <fieldset>
            <legend className="label mb-2">Təyin olunmuş filiallar</legend>
            <div className="pair">
              {ctx.branches
                .filter((b) => b.assigned)
                .map((b) => (
                  <label className="flex gap-2 items-center" key={b.id}>
                    <input
                      type="checkbox"
                      name="branchIds"
                      value={b.id}
                      defaultChecked={user?.branches.includes(b.id)}
                    />
                    {b.name}
                    {!b.active ? ' (arxivdə)' : ''}
                  </label>
                ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label mb-2">Fərdi icazələr</legend>
            {Object.entries(capabilities).map(([k, v]) => {
              const value = user?.overrides[k as keyof typeof capabilities]
              const yes =
                role === 'manager'
                  ? !['users', 'branches'].includes(k)
                  : role === 'viewer'
                    ? k === 'view'
                    : ['view', 'add', 'remove'].includes(k)
              return (
                <label key={k} className="permission">
                  {v}
                  <select name={k} defaultValue={value === undefined ? '' : value ? 'yes' : 'no'}>
                    <option value="">Rola görə · {yes ? 'Bəli' : 'Xeyr'}</option>
                    <option value="yes">İcazə ver</option>
                    <option value="no">Qadağan et</option>
                  </select>
                </label>
              )
            })}
          </fieldset>
        </>
      )}
    </FormDialog>
  )
}
export function Users({ ctx, team }: { ctx: Context; team: Employee[] }) {
  return (
    <>
      <Heading
        title="İstifadəçilər və icazələr"
        subtitle="İstifadəçilərin giriş hüquqlarını rol və filial üzrə idarə edin"
      >
        <EditEmployee ctx={ctx} />
      </Heading>
      <section className="panel">
        {team.map((u) => (
          <div className="employee" key={u.id}>
            <div>
              <strong>{u.name}</strong>
              {u.id === ctx.me.id ? ' (siz)' : ''}
              <div className="muted">{u.email}</div>
            </div>
            <div>
              {roles[u.role]}
              <div className="muted">
                {u.role === 'super_admin'
                  ? 'Bütün filiallar'
                  : ctx.branches
                      .filter((b) => u.branches.includes(b.id))
                      .map((b) => b.name)
                      .join(', ')}
              </div>
            </div>
            <span className={u.active ? 'badge' : 'badge gray'}>{u.active ? 'Aktiv' : 'Deaktiv'}</span>
            {u.id !== ctx.me.id && (
              <div className="flex gap-2">
                <EditEmployee user={u} ctx={ctx} />
                <FormDialog
                  title={u.active ? 'İstifadəçini deaktiv et' : 'İstifadəçini yenidən aktiv et'}
                  danger={u.active}
                  submit={u.active ? 'Deaktiv et' : 'Aktiv et'}
                  defaults={{ ...u, active: !u.active }}
                  trigger={
                    <Button variant="ghost" size="sm">
                      {u.active ? 'Deaktiv et' : 'Aktiv et'}
                    </Button>
                  }
                  action="employee"
                >
                  <p>
                    «{u.name}» hesabına giriş {u.active ? 'dayandırılsın' : 'bərpa edilsin'}? İstifadəçi
                    sistemə yenidən daxil olmalıdır.
                  </p>
                </FormDialog>
              </div>
            )}
          </div>
        ))}
      </section>
    </>
  )
}
export function Settings({ ctx }: { ctx: Context }) {
  const c = ctx.company
  const [currency, setCurrency] = useState(c.currency),
    [zone, setZone] = useState(c.timezone)
  const items = (list: string[]) => list.map((id) => ({ id, name: id }))
  return (
    <>
      <Heading title="Ayarlar" subtitle="Şirkət parametrləri və şəxsi hesabınız" />
      <section className="panel p-6 max-w-2xl">
        <h2>Şirkət məlumatları</h2>
        {Object.entries({ 'Şirkətin adı': c.name, Valyuta: c.currency, 'Saat qurşağı': c.timezone }).map(
          ([k, v]) => (
            <div className="spread border-b py-4" key={k}>
              <span className="muted">{k}</span>
              {v}
            </div>
          ),
        )}
        {ctx.me.role === 'super_admin' && (
          <FormDialog
            onStart={() => {
              setCurrency(c.currency)
              setZone(c.timezone)
            }}
            title="Şirkət məlumatlarını redaktə et"
            trigger={
              <Button variant="outline" className="mt-5">
                <Pencil />
                Şirkət məlumatlarını redaktə et
              </Button>
            }
            action="settings"
          >
            <label>
              Şirkətin adı
              <input name="name" required defaultValue={c.name} maxLength={80} />
            </label>
            <Field label="Valyuta">
              <Picker
                name="currency"
                label="Valyuta"
                value={currency}
                onChange={setCurrency}
                items={items(Intl.supportedValuesOf('currency'))}
              />
            </Field>
            <Field label="Saat qurşağı">
              <Picker
                name="timezone"
                label="Saat qurşağı"
                value={zone}
                onChange={setZone}
                items={items(['UTC', ...Intl.supportedValuesOf('timeZone')])}
              />
            </Field>
            {currency !== c.currency && (
              <p className="notice">
                Valyutanı dəyişdikdə yalnız valyuta işarəsi dəyişir. Məbləğlər yeni məzənnə ilə
                hesablanmır.
              </p>
            )}
          </FormDialog>
        )}
        <h2 className="mt-8">Hesabınız</h2>
        <p className="mt-3">
          {ctx.me.name} · {roles[ctx.me.role]}
        </p>
        <p className="muted">{ctx.me.email}</p>
      </section>
    </>
  )
}
