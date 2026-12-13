'use client'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { authenticate } from '@/lib/auth'
import { Brand } from './brand'
import { Button } from './ui/button'
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'

export function SignIn({ mode, notice }: { mode: 'login' | 'password' | 'recover'; notice?: string }) {
  const [result, action, busy] = useActionState(authenticate, '')
  const [show, setShow] = useState(false)
  const reset = mode === 'password'
  const login = mode === 'login'
  return (
    <main className="gateway">
      <section className="welcome">
        <Brand />
        <div className="botanical" aria-hidden="true">
          <svg viewBox="0 0 600 780" fill="none">
            {Array.from({ length: 23 }, (_, n) => (
              <g key={n} stroke="currentColor" strokeWidth="1.15" opacity={0.78 - n * 0.018}>
                <path
                  d={`M308 778 Q${340 + n * 5} ${330 + n * 9} ${150 + n * 8} 58 Q${-65 + n * 13} ${362 + n * 5} 308 778Z`}
                />
                <path
                  d={`M308 778 Q${270 + n * 8} ${408 + n * 5} 559 ${213 + n * 10} Q${634 - n * 10} 555 308 778Z`}
                />
                <path
                  d={`M308 778 Q${230 - n * 6} ${522 + n * 7} -40 ${450 + n * 9} Q43 ${754 - n * 5} 308 778Z`}
                />
              </g>
            ))}
          </svg>
        </div>
        <div className="welcome-copy">Salonun stok idarəetməsi</div>
      </section>
      <section className="access">
        <div>
          <div className="mobile-brand">
            <Brand />
          </div>
          <h1>{login ? 'Xoş gəlmisiniz' : reset ? 'Şifrə yaradın' : 'Şifrəni bərpa edin'}</h1>
          <p>
            {login
              ? 'Stoku idarə etmək üçün hesabınıza daxil olun.'
              : reset
                ? 'Yeni şifrəniz ən azı 12 simvoldan ibarət olmalıdır.'
                : 'Bərpa keçidini almaq üçün iş e-poçtunuzu daxil edin.'}
          </p>
          <form
            action={(form) => {
              const hash = new URLSearchParams(location.hash.slice(1))
              if (reset) {
                form.set('token_hash', hash.get('token_hash') || '')
                form.set('type', hash.get('type') || '')
              }
              action(form)
            }}
          >
            <input type="hidden" name="mode" value={mode} />
            {!reset && (
              <label>
                İş e-poçtu
                <input
                  type="email"
                  autoComplete="email"
                  name="email"
                  placeholder="ad@salon.az"
                  required
                />
              </label>
            )}
            {(login || reset) && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="pw">{reset ? 'Yeni şifrə' : 'Şifrə'}</label>
                  {login && <Link href="/recover">Şifrəni unutmusunuz?</Link>}
                </div>
                <div className="relative">
                  <input
                    id="pw"
                    type={show ? 'text' : 'password'}
                    autoComplete={reset ? 'new-password' : 'current-password'}
                    minLength={reset ? 12 : 1}
                    name="password"
                    required
                    placeholder="Şifrənizi daxil edin"
                  />
                  <button
                    className="absolute right-0 inset-y-0 px-4"
                    type="button"
                    aria-label={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            )}
            {reset && (
              <label>
                Şifrəni təkrarlayın
                <input type="password" name="confirm" autoComplete="new-password" required />
              </label>
            )}
            {(result || notice) && (
              <p className="notice" role="status">
                {result || notice}
              </p>
            )}
            <Button className="w-full h-12 mt-1" disabled={busy}>
              {busy
                ? 'Gözləyin…'
                : login
                  ? 'Daxil ol'
                  : reset
                    ? 'Şifrəni yadda saxla'
                    : 'Bərpa keçidini göndər'}{' '}
              <ArrowRight />
            </Button>
          </form>
          <div className="mt-8 flex gap-2 text-xs justify-center items-center text-muted-foreground">
            {login ? (
              <>
                <LockKeyhole size={14} />
                Yalnız əməkdaşlar üçün
              </>
            ) : (
              <Link href={reset ? '/recover' : '/login'}>
                {reset ? 'Yeni keçid istə' : 'Girişə qayıt'}
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
