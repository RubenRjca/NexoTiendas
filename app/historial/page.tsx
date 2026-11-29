'use client'
import Link from 'next/link'
import { History, Trash2, ExternalLink, ChevronRight } from 'lucide-react'
import { SEED_STORES } from '@/features/stores/seed-data'
import { useFavorites } from '@/components/favorites-context'
import { StoreMonogram } from '@/components/store-monogram'

const timeFmt = new Intl.DateTimeFormat('es-VE', { dateStyle: 'medium', timeStyle: 'short' })

export default function HistorialPage() {
  const { history, clearHistory, hydrated } = useFavorites()
  const entries = history
    .map((e) => ({ entry: e, store: SEED_STORES.find((s) => s.slug === e.slug) }))
    .filter((x): x is { entry: (typeof history)[number]; store: NonNullable<typeof x.store> } => Boolean(x.store))

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold">Mi actividad</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Historial de visitas</h1>
          <p className="mt-1 text-sm text-noche/65 dark:text-papel/65">Tiendas que visitaste desde la red. Se guarda solo en este dispositivo.</p>
        </div>
        {entries.length > 0 && (
          <button type="button" onClick={clearHistory} className="inline-flex items-center gap-2 text-xs font-bold text-red-500 underline underline-offset-4 hover:brightness-110">
            <Trash2 size={14} aria-hidden /> Borrar historial
          </button>
        )}
      </div>

      {hydrated && entries.length === 0 ? (
        <div role="status" className="card mt-8 flex flex-col items-center gap-4 px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/10"><History size={30} className="text-sky-500" aria-hidden /></span>
          <div>
            <p className="font-display text-lg font-bold text-noche dark:text-white">Aún no visitas tiendas</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-noche/65 dark:text-papel/65">Cuando toques “Entrar a la Tienda”, la visita quedará registrada aquí.</p>
          </div>
          <Link href="/#explorar" className="btn-gold">Explorar la red</Link>
        </div>
      ) : (
        <ol className="mt-6 divide-y divide-noche/10 overflow-hidden rounded-2xl border border-noche/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-noche-700/60">
          {entries.map(({ entry, store }) => (
            <li key={`${entry.slug}-${entry.visitedAt}`}>
              <div className="flex items-center gap-3 p-4 transition hover:bg-noche/[0.03] dark:hover:bg-white/[0.03]">
                <Link href={`/tienda/${store.slug}`} aria-label={`Ver ficha de ${store.name}`}>
                  <StoreMonogram name={store.name} color={store.logoColor} logoUrl={store.logoUrl} size={52} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/tienda/${store.slug}`} className="block truncate font-display text-sm font-bold text-noche hover:text-naranja dark:text-white dark:hover:text-gold">
                    {store.name}
                  </Link>
                  <p className="mt-0.5 text-[11px] font-semibold text-noche/55 dark:text-papel/55">
                    {timeFmt.format(new Date(entry.visitedAt))} · {store.city}
                  </p>
                </div>
                <a href={store.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${store.name} (se abre en pestaña nueva)`} className="flex h-11 w-11 items-center justify-center rounded-xl border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold">
                  <ExternalLink size={18} aria-hidden />
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 flex items-center justify-center gap-1 text-[11px] text-noche/45 dark:text-papel/45"><ChevronRight size={12} aria-hidden /> El historial nunca sale de este dispositivo.</p>
    </div>
  )
}
