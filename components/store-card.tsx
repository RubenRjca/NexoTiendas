'use client'
import Link from 'next/link'
import { ExternalLink, Heart, MapPin, MessageCircle, Star, ShieldCheck } from 'lucide-react'
import { categoryLabel } from '@/lib/constants'
import type { Store } from '@/types'
import { StoreMonogram } from './store-monogram'
import { PlanBadge } from './plan-badge'
import { useFavorites } from './favorites-context'

/** Registra la visita en el historial local y abre la tienda real en pestaña nueva. */
function visit(store: Store, recordVisit: (slug: string) => void) {
  recordVisit(store.slug)
  window.open(store.url, '_blank', 'noopener,noreferrer')
}

export function StoreCard({ store }: { store: Store }) {
  const { isFavorite, toggleFavorite, recordVisit, hydrated } = useFavorites()
  const fav = hydrated && isFavorite(store.slug)

  return (
    <article className="card group flex h-full flex-col gap-3 p-4 hover:-translate-y-1 hover:border-gold/50 hover:shadow-glow">
      <div className="flex items-start gap-3">
        <Link href={`/tienda/${store.slug}`} aria-label={`Ver ficha de ${store.name}`} className="shrink-0">
          <StoreMonogram name={store.name} color={store.logoColor} logoUrl={store.logoUrl} size={64} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <PlanBadge plan={store.plan} />
            {store.verified && (
              <span title="Negocio verificado por Nexo Tiendas" className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                <ShieldCheck size={11} strokeWidth={2.5} aria-hidden /> Verificado
              </span>
            )}
          </div>
          <h3 className="mt-1.5 truncate font-display text-base font-bold leading-tight text-noche dark:text-white">
            <Link href={`/tienda/${store.slug}`} className="transition hover:text-naranja dark:hover:text-gold">{store.name}</Link>
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-noche/60 dark:text-papel/60">
            <MapPin size={11} aria-hidden /> {store.zone ? `${store.zone}, ` : ''}{store.city} · {categoryLabel(store.category)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(store.slug)}
          aria-pressed={fav}
          aria-label={fav ? `Quitar ${store.name} de favoritos` : `Guardar ${store.name} en favoritos`}
          className="rounded-xl p-2 transition hover:bg-red-500/10"
        >
          <Heart size={20} aria-hidden className={fav ? 'fill-red-500 text-red-500' : 'text-noche/35 dark:text-papel/35'} />
        </button>
      </div>

      <p className="line-clamp-2 min-h-[2.5rem] text-[13px] leading-snug text-noche/80 dark:text-papel/85">{store.offer}.</p>

      <div className="flex items-center justify-between text-[11px] font-semibold text-noche/60 dark:text-papel/60">
        <span className="inline-flex items-center gap-1" aria-label={`Calificación ${store.rating} de 5`}>
          <Star size={12} className="fill-gold text-gold" aria-hidden /> {store.rating.toFixed(1)}
          <span className="font-normal text-noche/45 dark:text-papel/45">({store.reviews.toLocaleString('es-VE')})</span>
        </span>
        <span className="hidden sm:inline">{store.hours.split('·')[0]}</span>
      </div>

      <div className="mt-auto flex items-center gap-2">
        <button type="button" onClick={() => visit(store, recordVisit)} className="btn-gold flex-1 !py-2.5 text-[13px]">
          <ExternalLink size={15} aria-hidden /> Entrar a la Tienda
        </button>
        <a
          href={`https://wa.me/${store.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Escribir por WhatsApp a ${store.name}`}
          title="WhatsApp"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-600/30 bg-emerald-500/10 text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-400"
        >
          <MessageCircle size={19} aria-hidden />
        </a>
      </div>
    </article>
  )
}
