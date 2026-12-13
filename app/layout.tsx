import { ValidationMessages } from '@/components/validation'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/newsreader'
import './globals.css'
import { Toaster } from 'sonner'
export const metadata = {
  title: { default: 'Petal · Stok', template: '%s · Petal' },
  robots: { index: false, follow: false },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az">
      <body>
        <ValidationMessages />
        {children}
        <Toaster
          containerAriaLabel="Bildirişlər"
          toastOptions={{ closeButtonAriaLabel: 'Bildirişi bağla' }}
          position="bottom-right"
          duration={2600}
          richColors
          closeButton
        />
      </body>
    </html>
  )
}
