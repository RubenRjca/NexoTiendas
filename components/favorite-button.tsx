'use client'
import { Heart } from 'lucide-react'
import { useFavorites } from '@/components/favorites-context'

export function FavoriteButton({ slug, name, large = false }: { slug: string; name: string; large?: boolean }) {
  const { isFavorite, toggleFavorite, hydrated } = useFavorites()
  const fav = hydrated && isFavorite(slug)
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(slug)}
      aria-pressed={fav}
      aria-label={fav ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
      className={`inline-flex items-center gap-2 rounded-xl border font-display font-semibold transition active:scale-[0.97] ${
        large ? 'px-5 py-3 text-sm' : 'px-4 py-2 text-xs'
      } ${fav
        ? 'border-red-400/40 bg-red-500/10 text-red-600 dark:text-red-400'
        : 'border-noche/15 text-noche/70 hover:border-red-400 hover:text-red-500 dark:border-white/15 dark:text-papel/75'}`}
    >
      <Heart size={large ? 18 : 16} aria-hidden className={fav ? 'fill-current' : ''} />
      {fav ? 'Guardada en favoritos' : 'Guardar en favoritos'}
    </button>
  )
}
