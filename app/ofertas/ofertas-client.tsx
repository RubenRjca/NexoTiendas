'use client'
// ── Ofertas y Premios — descubrimiento de anuncios vigentes ──────
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Tag, Gift, ExternalLink, BadgeCheck, Loader2, Sparkles } from 'lucide-react'
import { fetchAnnouncements, timeLeft, isRecent } from '@/lib/feed'
import { VerifiedBadge } from '@/components/verified-badge'
import type { StoreAnnouncement, AnnouncementKind } from '@/types'

type Filter = 'all' | AnnouncementKind

export function OfertasClient() {
  const [items, setItems] = useState<StoreAnnouncement[] | null>(null)
  const [source, setSource] = useState<'live' | 'demo' | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    fetchAnnouncements().then(({ items, source }) => { setItems(items); setSource(source) })
  }, [])

  const filtered = useMemo(() => (items ?? []).filter((a) => filter === 'all' || a.type === filter), [items, filter])

  const tab = (id: Filter, label: string, Icon: typeof Tag) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={filter === id}
      onClick={() => setFilter(id)}
      className={`flex h-11 items-center gap-2 rounded-xl px-4 font-display text-xs font-bold transition ${filter === id ? 'bg-noche text-gold shadow dark:bg-gold dark:text-noche' : 'text-noche/65 hover:text-noche dark:text-papel/65 dark:hover:text-white'}`}
    >
      <Icon size={15} aria-hidden /> {label}
    </button>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold"><Sparkles size={14} aria-hidden /> Red Nexo</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Ofertas y Premios</h1>
          <p className="mt-1 max-w-xl text-sm text-noche/70 dark:text-papel/75">Promociones, descuentos y dinámicas de sorteos publicadas por las tiendas activas de la red. Sigue a tus favoritas y entérate primero.</p>
        </div>
        <div role="tablist" aria-label="Filtrar anuncios" className="flex gap-1 rounded-2xl border border-noche/10 bg-noche/5 p-1 dark:border-white/10 dark:bg-white/5">
          {tab('all', 'Todas', Sparkles)}
          {tab('promo', 'Promociones', Tag)}
          {tab('prize', 'Sorteos y premios', Gift)}
        </div>
      </header>

      {source === 'demo' && (
        <p role="status" className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          Mostrando ejemplos de la red (sin conexión en este momento). Las ofertas reales aparecen cuando el servicio está disponible.
        </p>
      )}

      {items === null ? (
        <div className="flex h-48 items-center justify-center"><Loader2 size={30} className="animate-spin text-naranja dark:text-gold" aria-label="Cargando ofertas" /></div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-noche/20 px-6 py-12 text-center dark:border-white/15">
          <Gift size={34} className="mx-auto text-noche/35 dark:text-papel/35" aria-hidden />
          <p className="mt-3 font-display text-base font-bold text-noche dark:text-white">Aún no hay {filter === 'prize' ? 'sorteos' : filter === 'promo' ? 'promociones' : 'anuncios'} vigentes</p>
          <p className="mt-1 text-xs text-noche/60 dark:text-papel/60">Sigue a tus tiendas favoritas: aquí verás cada promoción y dinámica apenas la publiquen.</p>
          <Link href="/favoritos" className="btn-gold mt-5 inline-flex">Ver mis tiendas</Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((a) => (
            <li key={a.id} className="card flex flex-col overflow-hidden">
              {a.imageUrl && (
                <div className="relative h-40 w-full overflow-hidden">
                  <Image src={a.imageUrl} alt={a.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 380px" className="object-cover" loading="lazy" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-gold backdrop-blur">
                    {a.type === 'prize' ? <Gift size={12} aria-hidden /> : <Tag size={12} aria-hidden />}
                    {a.type === 'prize' ? 'Sorteo / Premio' : 'Promoción'}
                  </span>
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                {!a.imageUrl && (
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-naranja dark:text-gold">
                    {a.type === 'prize' ? <Gift size={12} aria-hidden /> : <Tag size={12} aria-hidden />}
                    {a.type === 'prize' ? 'Sorteo / Premio' : 'Promoción'}
                  </span>
                )}
                <h2 className="mt-2 font-display text-base font-extrabold leading-snug text-noche dark:text-white">{a.title}</h2>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-noche/75 dark:text-papel/75">{a.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                  <Link href={`/tienda/${a.storeSlug}`} className="group inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-naranja transition hover:opacity-80 dark:text-gold">
                    <span className="truncate">{a.storeName}</span>
                    {a.storeVerified && <BadgeCheck size={13} className="shrink-0 text-emerald-500" aria-label="Tienda verificada" />}
                    <ExternalLink size={12} className="shrink-0 opacity-60" aria-hidden />
                  </Link>
                  <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-noche/50 dark:text-papel/50">{timeLeft(a.expiresAt)}{isRecent(a.publishedAt) ? ' · Nuevo' : ''}</span>
                </div>
                <div className="mt-2 border-t border-noche/10 pt-2 dark:border-white/10">
                  <VerifiedBadge tier={a.storeTier ?? (a.storeVerified ? 'verified' : 'none')} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
