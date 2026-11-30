'use client'
import Link from 'next/link'
import { ExternalLink, Heart, MapPin, MessageCircle, Star, ShieldCheck, ShieldAlert, Award, Ticket, Store as StoreIcon, Bike, Globe } from 'lucide-react'
import { distanceLabel } from '@/lib/geo'
import { OpenNowBadge } from '@/components/open-now-badge'
import { SERVICE_MODE_LABEL } from '@/lib/opening-hours'
import { categoryLabel } from '@/lib/constants'
import type { Store } from '@/types'
import { StoreMonogram } from './store-monogram'
import { PlanBadge } from './plan-badge'
import { useFavorites } from './favorites-context'
import { SecureExternalLink } from './secure-external-link'

/** Registra la visita en el historial local (al confirmar el aviso de seguridad). */


export function StoreCard({ store, couponLabel, distanceKm }: { store: Store; couponLabel?: string | null; distanceKm?: number | null }) {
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
            {(() => {
              const tier = store.verifiedTier ?? (store.verified ? 'verified' : 'none')
              if (tier === 'physical') {
                return (
                  <span title="Tienda Física Auditada: Nexo comprobó el local físico de este comercio" className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gradient-to-r from-amber-400/20 to-yellow-300/20 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-gold">
                    <Award size={11} strokeWidth={2.5} aria-hidden /> Física Auditada
                  </span>
                )
              }
              if (tier === 'verified') {
                return (
                  <span title="Tienda Verificada: comercio validado por administración de Nexo" className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck size={11} strokeWidth={2.5} aria-hidden /> Verificada
                  </span>
                )
              }
              return (
                <span title="Perfil registrado — Verifica antes de realizar pagos" className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  <ShieldAlert size={11} strokeWidth={2.5} aria-hidden /> Perfil registrado
                </span>
              )
            })()}
          </div>
          <h3 className="mt-1.5 truncate font-display text-base font-bold leading-tight text-noche dark:text-white">
            <Link href={`/tienda/${store.slug}`} className="transition hover:text-naranja dark:hover:text-gold">{store.name}</Link>
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-noche/60 dark:text-papel/60">
            <MapPin size={11} aria-hidden /> {store.zone ? `${store.zone}, ` : ''}{store.city} · {categoryLabel(store.category)}
          </p>
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {couponLabel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-gold/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-gold" title="Cupón activo — canjéalo en la ficha de la tienda">
                <Ticket size={10} aria-hidden /> Cupón · {couponLabel}
              </span>
            )}
            {typeof distanceKm === 'number' && Number.isFinite(distanceKm) && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300">
                a {distanceLabel(distanceKm)}
              </span>
            )}
          </span>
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

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-semibold text-noche/60 dark:text-papel/60">
        <span className="inline-flex items-center gap-1" aria-label={`Calificación ${store.rating} de 5`}>
          <Star size={12} className="fill-gold text-gold" aria-hidden /> {store.rating.toFixed(1)}
          <span className="font-normal text-noche/45 dark:text-papel/45">({store.reviews.toLocaleString('es-VE')})</span>
        </span>
        <OpenNowBadge hours={store.openingHours} />
      </div>
      {/* Modalidad de atención */}
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Modalidad de atención">
        {(store.serviceModes ?? ['physical']).map((m) => {
          const Icon = m === 'physical' ? StoreIcon : m === 'delivery' ? Bike : Globe
          return (
            <span key={m} className="inline-flex items-center gap-1 rounded-full bg-noche/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-noche/60 dark:bg-white/5 dark:text-papel/60">
              <Icon size={10} aria-hidden /> {SERVICE_MODE_LABEL[m]}
            </span>
          )
        })}
      </div>

      <div className="mt-auto flex items-center gap-2">
        <SecureExternalLink href={store.url} className="btn-gold flex-1 !py-2.5 text-[13px]" ariaLabel={`Entrar a la tienda ${store.name} (se abrirá un aviso de seguridad)`} onContinue={() => recordVisit(store.slug)}>
          <ExternalLink size={15} aria-hidden /> Entrar a la Tienda
        </SecureExternalLink>
        <SecureExternalLink
          href={`https://wa.me/${store.whatsapp}`}
          ariaLabel={`Escribir por WhatsApp a ${store.name} (se abrirá un aviso de seguridad)`}
          title="WhatsApp"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-600/30 bg-emerald-500/10 text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-400"
        >
          <MessageCircle size={19} aria-hidden />
        </SecureExternalLink>
      </div>
    </article>
  )
}
