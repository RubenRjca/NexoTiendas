import Link from 'next/link'
import Image from 'next/image'
import { WifiOff, RefreshCw } from 'lucide-react'

export const metadata = { title: 'Sin conexión' }

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <Image src="/brand/isotipo.png" alt="" width={88} height={88} className="opacity-90" />
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-noche/5 dark:bg-white/10">
        <WifiOff size={28} className="text-naranja dark:text-gold" aria-hidden />
      </span>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-noche dark:text-white">Sin conexión, por ahora</h1>
        <p className="mt-2 text-sm leading-relaxed text-noche/70 dark:text-papel/75">
          Las páginas que ya visitaste siguen disponibles. Cuando vuelva el internet, Nexo Tiendas se sincroniza sola — no necesitas reinstalar nada.
        </p>
      </div>
      <Link href="/" className="btn-gold"><RefreshCw size={17} aria-hidden /> Reintentar</Link>
    </div>
  )
}
