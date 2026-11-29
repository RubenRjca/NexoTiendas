'use client'
import Link from 'next/link'
import { Heart, Trash2 } from 'lucide-react'
import { SEED_STORES } from '@/features/stores/seed-data'
import { useFavorites } from '@/components/favorites-context'
import { StoreCard } from '@/components/store-card'

export default function FavoritosPage() {
  const { favorites, removeFavorite, hydrated } = useFavorites()
  const favorited = SEED_STORES.filter((s) => favorites.includes(s.slug))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold">Mi cuenta</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Mis favoritos</h1>
          <p className="mt-1 text-sm text-noche/65 dark:text-papel/65">{hydrated ? `${favorited.length} ${favorited.length === 1 ? 'tienda guardada' : 'tiendas guardadas'} en este dispositivo` : 'Cargando…'}</p>
        </div>
        {favorited.length > 0 && (
          <button type="button" onClick={() => favorites.forEach(removeFavorite)} className="inline-flex items-center gap-2 text-xs font-bold text-red-500 underline underline-offset-4 hover:brightness-110">
            <Trash2 size={14} aria-hidden /> Vaciar favoritos
          </button>
        )}
      </div>

      {hydrated && favorited.length === 0 ? (
        <div role="status" className="card mt-8 flex flex-col items-center gap-4 px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10"><Heart size={30} className="text-red-400" aria-hidden /></span>
          <div>
            <p className="font-display text-lg font-bold text-noche dark:text-white">Aún no guardas tiendas</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-noche/65 dark:text-papel/65">Toca el corazón en cualquier tienda y aparecerá aquí, aunque cierres la app.</p>
          </div>
          <Link href="/#explorar" className="btn-gold">Explorar la red</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favorited.map((s) => <StoreCard key={s.id} store={s} />)}
        </div>
      )}
    </div>
  )
}
