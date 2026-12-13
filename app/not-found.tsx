import Link from 'next/link'
export default function NotFound() {
  return (
    <main className="empty min-h-screen">
      <h1>Səhifə tapılmadı</h1>
      <Link href="/dashboard" className="underline">
        İcmala qayıt
      </Link>
    </main>
  )
}
