'use client'
// ── Categorías de la red en modo app instalada (v5) ─────────────
// Solo visible cuando la app corre instalada (PWA standalone).
// · Vista principal: cada categoría con sus tiendas en carrusel horizontal (snap).
// · Al tocar la categoría o "Ver todas": vista enfocada con cuadrícula de
//   2 columnas y scroll vertical (alturas balanceadas, sin huecos).
// En el navegador normal no se renderiza nada: la web pública no cambia.
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, ChevronRight, MapPin, Star, Ticket, LayoutGrid, MoveHorizontal,
} from 'lucide-react'
import { useStandalone } from '@/components/use-standalone'
import { StoreMonogram } from '@/components/store-monogram'
import { PlanBadge } from '@/components/plan-badge'
import { CATEGORY_ICONS, CATEGORY_LABELS, CATEGORY_TINTS } from '@/features/stores/category-meta'
import { PLAN_WEIGHT, CATEGORIES } from '@/lib/constants'
import type { CategoryId, Store } from '@/types'

interface ActiveCoupon { couponId: string; storeSlug: string; label: string }

const byPlanThenRating = (a: Store, b: Store) =>
  (PLAN_WEIGHT[b.plan] - PLAN_WEIGHT[a.plan]) || b.rating - a.rating

function CompactStoreCard({ store, couponLabel }: { store: Store; couponLabel: string | null }) {
  return (
    <Link
      href={`/tienda/${store.slug}`}
      aria-label={`Ver la ficha de ${store.name}`}
      className="card group flex h-full w-full flex-col gap-2 p-3 outline-none transition hover:-translate-y-0.5 hover:border-gold/50 focus-visible:ring-2 focus-visible:ring-gold"
    >
      <div className="flex items-center gap-2">
        <StoreMonogram name={store.name} color={store.logoColor} logoUrl={store.logoUrl} size={44} />
        <div className="min-w-0">
          <PlanBadge plan={store.plan} />
          <h3 className="mt-1 line-clamp-2 min-h-[2rem] font-display text-[11px] font-bold leading-snug text-noche transition group-hover:text-naranja dark:text-white dark:group-hover:text-gold">
            {store.name}
          </h3>
        </div>
      </div>
      <p className="flex items-center gap-1 truncate text-[10px] font-semibold text-noche/55 dark:text-papel/55">
        <MapPin size={10} aria-hidden /> {store.city} · {store.zone}
      </p>
      <p className="line-clamp-2 min-h-[1.9rem] text-[10px] leading-snug text-noche/75 dark:text-papel/75">{store.offer}.</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] font-bold text-noche/60 dark:text-papel/60">
        <span className="inline-flex items-center gap-1" aria-label={`Calificación ${store.rating} de 5`}>
          <Star size={10} className="fill-gold text-gold" aria-hidden /> {store.rating.toFixed(1)}
        </span>
        {couponLabel && (
          <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-gold/10 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-gold">
            <Ticket size={9} aria-hidden /> Cupón
          </span>
        )}
      </div>
      <span className="mt-1 inline-flex items-center justify-center gap-1 rounded-lg border border-noche/10 bg-noche/5 py-1.5 font-display text-[10px] font-extrabold uppercase tracking-wide text-noche/80 transition group-hover:border-gold group-hover:text-naranja dark:border-white/10 dark:bg-white/5 dark:text-papel/85 dark:group-hover:text-gold">
        Ver ficha <ChevronRight size={11} aria-hidden />
      </span>
    </Link>
  )
}

export function CategoryRails({ stores }: { stores: Store[] }) {
  const standalone = useStandalone()
  const [focused, setFocused] = useState<CategoryId | null>(null)
  const [coupons, setCoupons] = useState<ActiveCoupon[]>([])
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!standalone) return
    fetch('/api/coupons/active', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.ok && Array.isArray(data.items)) setCoupons(data.items as ActiveCoupon[]) })
      .catch(() => setCoupons([]))
  }, [standalone])

  // Al cambiar de vista, sube al inicio de la sección (evita saltos de scroll)
  useEffect(() => {
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [focused])

  const couponBySlug = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of coupons) if (!m.has(c.storeSlug)) m.set(c.storeSlug, c.label)
    return m
  }, [coupons])

  const grouped = useMemo(() => {
    const map = new Map<CategoryId, Store[]>()
    for (const s of stores) {
      const list = map.get(s.category) ?? []
      list.push(s)
      map.set(s.category, list)
    }
    for (const list of map.values()) list.sort(byPlanThenRating)
    return map
  }, [stores])

  const categories = useMemo(
    () => CATEGORIES.map((c) => ({ ...c, items: grouped.get(c.id) ?? [] })).filter((c) => c.items.length > 0),
    [grouped],
  )

  const focusedItems = focused ? (grouped.get(focused) ?? []) : []
  const focusedLabel = focused ? CATEGORY_LABELS[focused] : null
  const FocusedIcon = focused ? CATEGORY_ICONS[focused] : LayoutGrid

  if (!standalone || categories.length === 0) return null

  /* ════════ VISTA ENFOCADA — cuadrícula 2×N con scroll vertical ════════ */
  if (focused && focusedLabel) {
    return (
      <section ref={sectionRef} id="categorias-app" aria-labelledby="cat-focus-title" className="scroll-mt-24">
        <button
          type="button"
          onClick={() => setFocused(null)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-noche/12 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wide text-noche/70 transition hover:border-gold hover:text-naranja dark:border-white/12 dark:text-papel/75 dark:hover:text-gold"
        >
          <ArrowLeft size={14} aria-hidden /> Todas las categorías
        </button>
        <div className="mt-3 flex items-center gap-3">
          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${CATEGORY_TINTS[focused]}`}>
            <FocusedIcon size={26} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="cat-focus-title" className="font-display text-xl font-extrabold tracking-tight text-noche dark:text-white">{focusedLabel}</h2>
            <p className="text-[11px] font-semibold text-noche/55 dark:text-papel/55">{focusedItems.length} {focusedItems.length === 1 ? 'resultado' : 'resultados'} en la red</p>
          </div>
        </div>
        {/* Cuadrícula 2 en 2: alturas pareja por grid-rows implícito + h-full en tarjetas */}
        <div className="mx-auto mt-4 grid w-full max-w-3xl grid-cols-2 items-stretch gap-2.5 sm:gap-3">
          {focusedItems.map((store) => (
            <CompactStoreCard key={store.id} store={store} couponLabel={couponBySlug.get(store.slug) ?? null} />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFocused(null)}
          className="mx-auto mt-5 flex w-full max-w-3xl items-center justify-center gap-2 rounded-2xl border border-noche/10 py-3 text-[11px] font-bold text-noche/55 transition hover:text-naranja dark:border-white/10 dark:text-papel/55 dark:hover:text-gold"
        >
          <ArrowLeft size={13} aria-hidden /> Volver a todas las categorías
        </button>
      </section>
    )
  }

  /* ════════ VISTA PRINCIPAL — carrusel horizontal por categoría ════════ */
  return (
    <section ref={sectionRef} id="categorias-app" aria-labelledby="cat-rails-title" className="scroll-mt-24">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="cat-rails-title" className="section-title">Categorías de tienda</h2>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-noche/55 dark:text-papel/55">
            <MoveHorizontal size={13} aria-hidden /> Desliza hacia los lados · toca una categoría para ver todo
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-5">
        {categories.map(({ id, label, items }) => {
          const Icon = CATEGORY_ICONS[id]
          return (
            <div key={id} aria-label={`${label} (${items.length})`}>
              {/* Encabezado de la categoría: abre la vista enfocada 2×2 */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setFocused(id)}
                  aria-label={`Ver todas las tiendas de ${label}`}
                  className="flex min-w-0 items-center gap-2 rounded-2xl p-1 pr-2 text-left transition hover:bg-noche/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold dark:hover:bg-white/5"
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${CATEGORY_TINTS[id]}`}>
                    <Icon size={19} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-[13px] font-extrabold text-noche dark:text-white">{label}</span>
                    <span className="block text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{items.length} {items.length === 1 ? 'negocio' : 'negocios'}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFocused(id)}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-naranja transition hover:bg-naranja/10 dark:text-gold dark:hover:bg-gold/10"
                >
                  Ver todas <ChevronRight size={13} aria-hidden />
                </button>
              </div>
              {/* Fila deslizable */}
              <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth px-4 pb-1.5 sm:-mx-6 sm:px-6" role="list" aria-label={`Tiendas de ${label}`}>
                {items.map((store) => (
                  <div key={store.id} role="listitem" className="w-[216px] shrink-0 snap-start sm:w-[236px]">
                    <CompactStoreCard store={store} couponLabel={couponBySlug.get(store.slug) ?? null} />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
