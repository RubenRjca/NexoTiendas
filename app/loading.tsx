import Image from 'next/image'

/** Pantalla de carga con el isotipo mientras navegan entre secciones. */
export default function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4" role="status" aria-label="Cargando Nexo Tiendas">
      <Image src="/brand/isotipo.png" alt="" width={84} height={84} priority className="animate-pulse rounded-3xl" />
      <p className="font-display text-xs font-bold uppercase tracking-[0.35em] text-noche/45 dark:text-papel/45">Nexo Tiendas</p>
    </div>
  )
}
