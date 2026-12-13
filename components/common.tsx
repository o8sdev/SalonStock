'use client'
import { AlertDialog, Dialog, Popover } from 'radix-ui'
import { Command } from 'cmdk'
import { Check, ChevronsUpDown, Search, X, Inbox } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from './ui/button'
import { save } from '@/lib/actions'
import type { Named } from '@/lib/model'

// Store the ISO date for GET requests, while showing the local day.month.year order.
// Keep the native keyboard controls and mobile calendar available on focus.
export function DateField({
  name,
  label,
  value,
  compact = false,
}: {
  name: 'start' | 'end'
  label: string
  value?: string
  compact?: boolean
}) {
  const [date, setDate] = useState(value || '')
  return (
    <label className={compact ? 'date' : ''}>
      {label}
      <span className={'relative block ' + (compact ? 'mt-1 min-[681px]:mt-0' : 'mt-2')}>
        <input
          className="peer"
          lang="az-AZ"
          name={name}
          type="date"
          value={date}
          onChange={(e) => setDate(e.currentTarget.value)}
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 right-8 flex items-center bg-white pl-2 pointer-events-none peer-focus:hidden text-[13px] font-normal"
        >
          {date ? date.split('-').reverse().join('.') : 'gg.aa.iiii'}
        </span>
      </span>
    </label>
  )
}

export function Picker({
  items,
  label,
  value,
  onChange,
  name,
  placeholder = 'Seçin…',
  all,
  required = false,
}: {
  items: Named[]
  label: string
  name?: string
  value?: string
  onChange?: (id: string) => void
  placeholder?: string
  all?: string
  required?: boolean
}) {
  const [open, set] = useState(false)
  const [selected, choose] = useState('')
  const id = value ?? selected
  const options = all ? [{ id: '', name: all }, ...items] : items
  return (
    <Popover.Root open={open} onOpenChange={set} modal>
      {name && <input type="hidden" name={name} value={id} />}
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={label + (required ? ' (məcburi)' : '')}
          className="picker flex items-center gap-2 justify-between"
        >
          <span className="truncate">{options.find((i) => i.id === id)?.name || placeholder}</span>
          <ChevronsUpDown size={15} className="shrink-0 opacity-60" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={5} align="start" className="options">
          <Command label={label}>
            <div className="flex items-center px-3 border-b">
              <Search size={16} />
              <Command.Input placeholder="Axtar…" aria-label={label + ' üzrə axtarış'} />
            </div>
            <Command.List label="Təkliflər">
              <Command.Empty>Nəticə tapılmadı</Command.Empty>
              {options.map((item) => (
                <Command.Item
                  key={item.id}
                  value={item.name + ' ' + item.id}
                  onSelect={() => {
                    choose(item.id)
                    onChange?.(item.id)
                    set(false)
                  }}
                >
                  {item.name}
                  {item.id === id && <Check size={15} />}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="label">
      {label}
      {children}
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox strokeWidth={1.5} size={28} />
      {children}
    </div>
  )
}
export function Status({ active }: { active: boolean }) {
  return <span className={'badge ' + (!active ? 'gray' : '')}>{active ? 'Aktiv' : 'Arxivdə'}</span>
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children?: ReactNode
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="flex gap-2 flex-wrap items-center">{children}</div>
    </div>
  )
}
export function FormDialog({
  title,
  trigger,
  action,
  defaults,
  children,
  submit = 'Yadda saxla',
  danger,
  prepare,
  wide,
  onStart,
  disabled,
  confirmation,
}: {
  title: string
  trigger: ReactNode
  action: string
  defaults?: Record<string, unknown>
  children: ReactNode
  submit?: string
  danger?: boolean
  wide?: boolean
  onStart?: () => void
  disabled?: boolean
  confirmation?: (data: Record<string, unknown>) => string
  prepare?: (form: FormData) => Record<string, unknown> | Promise<Record<string, unknown>>
}) {
  const [review, setReview] = useState<{ text: string; data: Record<string, unknown> } | null>(null)
  const [open, set] = useState(false),
    [busy, pending] = useState(false),
    [error, report] = useState('')
  const router = useRouter()
  const key = useRef(''),
    lock = useRef(false)
  async function submitForm(form: FormData | undefined, confirmed?: Record<string, unknown>) {
    if (lock.current || disabled) return
    lock.current = true
    pending(true)
    report('')
    try {
      const data = confirmed ?? (form ? (prepare ? await prepare(form) : Object.fromEntries(form)) : {})
      if (!confirmed && confirmation) {
        const text = confirmation(data)
        if (text) {
          setReview({ text, data })
          return
        }
      }
      const result = await save(action, { ...defaults, ...data, request: key.current })
      if (result.error) {
        report(result.error)
        return
      }
      toast.success(action === 'invite' ? 'Dəvət göndərildi' : title + ' · Yadda saxlanıldı')
      set(false)
      router.refresh()
    } catch (err) {
      report(
        err instanceof Error && err.name === 'InputError'
          ? err.message
          : 'Dəyişikliyi təsdiqləmək mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.',
      )
    } finally {
      lock.current = false
      pending(false)
    }
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!lock.current) {
          if (v) {
            setReview(null)
            onStart?.()
            key.current = crypto.randomUUID()
            report('')
          }
          set(v)
        }
      }}
    >
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className={'dialog ' + (wide ? 'wide' : '')}
          onOpenAutoFocus={(e) => {
            if (window.innerWidth < 700) e.preventDefault()
          }}
        >
          <header>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button type="button" aria-label="Bağla" variant="ghost" size="icon">
                <X />
              </Button>
            </Dialog.Close>
          </header>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submitForm(new FormData(e.currentTarget))
            }}
          >
            <div className="fields">
              {children}
              {error && (
                <div role="alert" className="problem">
                  {error}
                </div>
              )}
            </div>
            <footer>
              <Dialog.Close asChild>
                <Button type="button" disabled={busy} variant="outline">
                  Ləğv et
                </Button>
              </Dialog.Close>
              <Button disabled={busy || disabled} variant={danger ? 'destructive' : 'default'}>
                {busy ? 'Saxlanılır…' : submit}
              </Button>
            </footer>
          </form>
          <AlertDialog.Root
            open={!!review}
            onOpenChange={(v) => {
              if (!v) setReview(null)
            }}
          >
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="overlay" style={{ zIndex: 50 }} />
              <AlertDialog.Content className="dialog" style={{ zIndex: 51 }}>
                <header>
                  <AlertDialog.Title>Əməliyyatı təsdiqləyin</AlertDialog.Title>
                </header>
                <AlertDialog.Description className="p-5 break-words">
                  {review?.text}
                </AlertDialog.Description>
                <footer>
                  <AlertDialog.Cancel asChild>
                    <Button type="button" variant="outline">
                      Geri
                    </Button>
                  </AlertDialog.Cancel>
                  <AlertDialog.Action asChild>
                    <Button
                      type="button"
                      disabled={busy}
                      variant={danger ? 'destructive' : 'default'}
                      onClick={() => {
                        if (review) void submitForm(undefined, review.data)
                      }}
                    >
                      Təsdiqlə
                    </Button>
                  </AlertDialog.Action>
                </footer>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function inputError(message: string): never {
  const err = new Error(message)
  err.name = 'InputError'
  throw err
}
