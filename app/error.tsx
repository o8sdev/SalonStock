'use client'
import Link from "next/link"
export default function ErrorBoundary({reset}:{reset:()=>void}){return <main className="empty min-h-screen" role="alert"><h2>Unable to load this page</h2><p>Check your connection and try again.</p><button className="underline" onClick={reset}>Try again</button><Link href="/login">Sign in again</Link></main>}
