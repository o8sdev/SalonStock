'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Dialog } from 'radix-ui'
import {
  ArrowRightLeft,
  Truck,
  History,
  LayoutDashboard,
  Boxes,
  Package,
  Tags,
  Ruler,
  Store,
  UsersRound,
  Settings2,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { logout } from '@/lib/auth'
import { sections, allowed, roles, type Context, type Section } from '@/lib/model'
import { Brand } from './brand'
import { Button } from './ui/button'
const icons = {
  dashboard: LayoutDashboard,
  movements: ArrowRightLeft,
  transfers: Truck,
  activity: History,
  inventory: Boxes,
  products: Package,
  categories: Tags,
  units: Ruler,
  branches: Store,
  users: UsersRound,
  settings: Settings2,
}
export function Shell({
  ctx,
  page,
  children,
}: {
  ctx: Context
  page: Section
  children: React.ReactNode
}) {
  const [open, set] = useState(false)
  const nav = (
    <>
      <div className="rail-brand">
        <Brand />
      </div>
      <div className="company">
        <Store size={18} />
        <span className="truncate">{ctx.company.name}</span>
      </div>
      <nav aria-label="Əsas menyu">
        {(Object.keys(sections) as Section[])
          .filter((k) => allowed(k, ctx.permissions))
          .map((k) => {
            const Icon = icons[k]
            return (
              <div key={k}>
                {(k === 'dashboard' || k === 'branches') && (
                  <h3>{k === 'dashboard' ? 'İş sahəsi' : 'İdarəetmə'}</h3>
                )}
                <Link
                  prefetch={false}
                  href={'/' + k}
                  aria-current={k === page ? 'page' : undefined}
                  onClick={() => set(false)}
                >
                  <Icon size={18} strokeWidth={1.7} />
                  {sections[k]}
                </Link>
              </div>
            )
          })}
      </nav>
      <div className="account">
        <span className="avatar">
          {ctx.me.name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join('')}
        </span>
        <div className="min-w-0 grow">
          <strong className="truncate block">{ctx.me.name}</strong>
          <small>{roles[ctx.me.role]}</small>
        </div>
        <form action={logout}>
          <Button variant="ghost" size="icon" title="Hesabdan çıx" aria-label="Hesabdan çıx">
            <LogOut />
          </Button>
        </form>
      </div>
    </>
  )
  return (
    <>
      <aside className="rail desktop">{nav}</aside>
      <div className="mobilebar">
        <Brand />
        <Dialog.Root open={open} onOpenChange={set}>
          <Dialog.Trigger asChild>
            <Button variant="ghost" size="icon" aria-label="Menyunu aç">
              <Menu />
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="overlay" />
            <Dialog.Content className="rail drawer" aria-describedby={undefined}>
              <Dialog.Title className="sr-only">Menyu</Dialog.Title>
              <Dialog.Close className="absolute right-4 top-7" aria-label="Menyunu bağla">
                <X size={19} />
              </Dialog.Close>
              {nav}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      <main className="workspace">
        <div className="layout">{children}</div>
      </main>
    </>
  )
}
