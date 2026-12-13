'use client'
import Link from 'next/link'
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main className="empty min-h-screen" role="alert">
      <h2>Səhifə yüklənmədi</h2>
      <p>İnternet bağlantınızı yoxlayıb yenidən cəhd edin.</p>
      <button className="underline" onClick={reset}>
        Yenidən cəhd et
      </button>
      <Link href="/login">Yenidən daxil ol</Link>
    </main>
  )
}
