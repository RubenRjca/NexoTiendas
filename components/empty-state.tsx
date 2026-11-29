import { SearchX } from 'lucide-react'

export function EmptyState({ onReset }: { onReset?: () => void }) {
  return (
    <div role="status" className="card flex flex-col items-center gap-4 px-6 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gold/15">
        <SearchX size={30} className="text-naranja dark:text-gold" aria-hidden />
      </div>
      <div>
        <p className="font-display text-lg font-bold text-noche dark:text-white">Nada por aquí… todavía</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-noche/65 dark:text-papel/70">
          No encontramos tiendas con esos filtros. Prueba con otra palabra —por ejemplo “arepas”, “repuestos” o “pan”— o amplía la zona.
        </p>
      </div>
      {onReset && (
        <button type="button" onClick={onReset} className="btn-ghost !py-2 text-sm">Limpiar filtros</button>
      )}
    </div>
  )
}
