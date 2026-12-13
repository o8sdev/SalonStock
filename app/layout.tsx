import '@fontsource-variable/dm-sans'
import '@fontsource-variable/newsreader'
import './globals.css'
import {Toaster} from 'sonner'
export const metadata={title:{default:'Petal · Inventory',template:'%s · Petal'},robots:{index:false,follow:false}}
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}<Toaster position="bottom-right" duration={2600} richColors closeButton /></body></html>
}
