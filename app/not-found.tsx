import Link from 'next/link'
import Image from 'next/image'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <Image src="/brand/isotipo.png" alt="" width={88} height={88} />
      <h1 className="font-display text-4xl font-extrabold text-noche dark:text-white">404</h1>
      <p className="text-sm leading-relaxed text-noche/70 dark:text-papel/75">
        Esta página no existe o la tienda fue retirada de la red. El resto del directorio sigue completo.
      </p>
      <Link href="/" className="btn-gold"><Compass size={17} aria-hidden /> Volver a explorar</Link>
    </div>
  )
}
