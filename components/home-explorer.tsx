'use client'
import { useEffect, useMemo, useState } from 'react'
import {
  Search, X, MapPin, ChevronDown, Loader2, ShieldCheck,
  Shirt, UtensilsCrossed, Wrench, Smartphone, ShoppingBasket, HeartPulse, Cog, Shapes, LayoutGrid,
} from 'lucide-react'
import { VE_LOCATIONS, VE_STATES, COMMON_ZONES } from '@/lib/constants'
import { filterStores, type StoreFilters } from '@/features/stores/search'
import type { CategoryId, Store } from '@/types'
import { StoreCard } from '@/components/store-card'
import { EmptyState } from '@/components/empty-state'

const CATEGORY_ICONS: Record<CategoryId, typeof Shirt> = {
  ropa: Shirt,
  comida: UtensilsCrossed,
  servicios: Wrench,
  tecnologia: Smartphone,
  mercado: ShoppingBasket,
  salud: HeartPulse,
  repuestos: Cog,
  otros: Shapes,
}
const CATEGORY_LABELS: Record<CategoryId, string> = {
  ropa: 'Ropa y Calzado',
  comida: 'Comida y Bebidas',
  servicios: 'Servicios y Oficios',
  tecnologia: 'Tecnología',
  mercado: 'Mercado y Hogar',
  salud: 'Salud y Belleza',
  repuestos: 'Repuestos',
  otros: 'Otros',
}
const CATEGORY_TINTS: Record<CategoryId, string> = {
  ropa: 'from-fuchsia-500/20 to-violet-500/20 text-fuchsia-600 dark:text-fuchsia-300',
  comida: 'from-orange-500/20 to-amber-500/20 text-orange-600 dark:text-amber-300',
  servicios: 'from-sky-500/20 to-blue-500/20 text-sky-600 dark:text-sky-300',
  tecnologia: 'from-cyan-500/20 to-teal-500/20 text-cyan-600 dark:text-cyan-300',
  mercado: 'from-lime-500/20 to-green-500/20 text-lime-700 dark:text-lime-300',
  salud: 'from-pink-500/20 to-rose-500/20 text-pink-600 dark:text-pink-300',
  repuestos: 'from-amber-500/20 to-yellow-500/20 text-amber-700 dark:text-amber-300',
  otros: 'from-slate-500/20 to-slate-400/20 text-slate-600 dark:text-slate-300',
}

/** Explorador principal: buscador en tiempo real + filtros Estado/Ciudad/Zona + categorías por íconos. */
export function HomeExplorer({ stores }: { stores: Store[] }) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<string>('all')
  const [city, setCity] = useState<string>('all')
  const [zone, setZone] = useState<string>('all')
  const [category, setCategory] = useState<CategoryId | 'all'>('all')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [pending, setPending] = useState(false)

  // Prefill desde ?q= (enlaces SearchAction / campañas)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) setQuery(q.slice(0, 120))
  }, [])

  // Indicador de carga breve para que el filtrado con muchos datos se sienta intencional
  useEffect(() => {
    if (!pending) return
    const t = window.setTimeout(() => setPending(false), 180)
    return () => window.clearTimeout(t)
  }, [pending])
  const touch = () => setPending(true)

  const cities = state === 'all' ? [] : (VE_LOCATIONS[state] ?? [])

  const filters: StoreFilters = useMemo(
    () => ({ query, state, city, zone, category, verifiedOnly }),
    [query, state, city, zone, category, verifiedOnly],
  )

  const results = useMemo(() => filterStores(stores, filters), [stores, filters])
  const featuredCount = results.filter((s) => s.plan !== 'basico').length

  const reset = () => {
    setQuery(''); setState('all'); setCity('all'); setZone('all'); setCategory('all'); setVerifiedOnly(false); touch()
  }

  const hasFilters =
    query.trim() !== '' || state !== 'all' || city !== 'all' || zone !== 'all' || category !== 'all' || verifiedOnly

  return (
    <section id="explorar" aria-labelledby="explorar-title" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="explorar-title" className="section-title">Explora la red</h2>
          <p className="mt-1 text-sm text-noche/65 dark:text-papel/70" aria-live="polite">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'} · {featuredCount} recomendados
          </p>
        </div>
        {hasFilters && (
          <button type="button" onClick={reset} className="text-sm font-bold text-naranja underline underline-offset-4 hover:brightness-110 dark:text-gold">
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Buscador principal */}
      <div className="relative mt-4">
        <Search size={20} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
        <label htmlFor="buscador-principal" className="sr-only">Buscar tiendas, productos, oficios o ciudades</label>
        <input
          id="buscador-principal"
          type="search"
          inputMode="search"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); touch() }}
          placeholder="Busca “Viste Bien”, “arepas”, “electricista”, “Maracaibo”…"
          className="input-base h-14 rounded-2xl pl-12 pr-12 text-base shadow-card"
          aria-describedby="buscador-ayuda"
        />
        {pending ? (
          <Loader2 size={20} aria-hidden className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-naranja dark:text-gold" />
        ) : query ? (
          <button type="button" onClick={() => { setQuery(''); touch() }} aria-label="Borrar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-noche/45 hover:bg-noche/5 dark:text-papel/50 dark:hover:bg-white/5">
            <X size={18} aria-hidden />
          </button>
        ) : null}
      </div>
      <p id="buscador-ayuda" className="mt-1.5 text-[11px] text-noche/50 dark:text-papel/50">Búsqueda instantánea por nombre, producto, servicio, categoría, ciudad o zona.</p>

      {/* Categorías en mosaicos ícono */}
      <div className="scrollbar-none -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrar por categoría">
        <button
          type="button"
          onClick={() => { setCategory('all'); touch() }}
          aria-pressed={category === 'all'}
          className={`flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl border p-2 transition ${
            category === 'all' ? 'border-gold bg-gold/10 ring-2 ring-gold' : 'border-noche/10 hover:border-gold dark:border-white/10'
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-slate-500/20 to-slate-400/10 text-noche dark:text-papel">
            <LayoutGrid size={22} aria-hidden />
          </span>
          <span className="text-[10px] font-bold leading-tight text-noche/80 dark:text-papel/80">Todas</span>
        </button>
        {(Object.keys(CATEGORY_LABELS) as CategoryId[]).map((id) => {
          const Icon = CATEGORY_ICONS[id]
          const active = category === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => { setCategory(active ? 'all' : id); touch() }}
              aria-pressed={active}
              className={`flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl border p-2 transition ${
                active ? 'border-gold bg-gold/10 ring-2 ring-gold' : 'border-noche/10 hover:border-gold dark:border-white/10'
              }`}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${CATEGORY_TINTS[id]}`}>
                <Icon size={22} aria-hidden />
              </span>
              <span className="text-[10px] font-bold leading-tight text-noche/80 dark:text-papel/80">{CATEGORY_LABELS[id]}</span>
            </button>
          )
        })}
      </div>

      {/* Selectores Estado / Ciudad / Zona */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="relative">
          <label htmlFor="filtro-estado" className="sr-only">Estado</label>
          <MapPin size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
          <select id="filtro-estado" value={state} onChange={(e) => { setState(e.target.value); setCity('all'); setZone('all'); touch() }} className="input-base appearance-none pl-11 pr-10">
            <option value="all">Todos los estados</option>
            {VE_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
        </div>
        <div className="relative">
          <label htmlFor="filtro-ciudad" className="sr-only">Ciudad</label>
          <select id="filtro-ciudad" value={city} disabled={state === 'all'} onChange={(e) => { setCity(e.target.value); touch() }} className="input-base appearance-none pr-10 disabled:opacity-50">
            <option value="all">{state === 'all' ? 'Primero elige un estado' : 'Todas las ciudades'}</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
        </div>
        <div className="relative">
          <label htmlFor="filtro-zona" className="sr-only">Zona o sector</label>
          <input
            id="filtro-zona"
            list="zonas-sugeridas"
            value={zone === 'all' ? '' : zone}
            onChange={(e) => { setZone(e.target.value.trim() === '' ? 'all' : e.target.value); touch() }}
            placeholder="Zona o sector (ej.: Centro)"
            className="input-base"
          />
          <datalist id="zonas-sugeridas">{COMMON_ZONES.map((z) => <option key={z} value={z} />)}</datalist>
        </div>
        <button
          type="button"
          onClick={() => { setVerifiedOnly((v) => !v); touch() }}
          aria-pressed={verifiedOnly}
          className={`mt-1 inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-4 py-2 text-xs font-bold transition sm:col-span-3 ${
            verifiedOnly
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500 dark:border-emerald-400 dark:text-emerald-300'
              : 'border-noche/15 text-noche/70 hover:border-emerald-500 hover:text-emerald-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-emerald-300'
          }`}
        >
          <ShieldCheck size={15} aria-hidden /> Solo tiendas verificadas
        </button>
      </div>

      {/* Resultados */}
      {results.length === 0 ? (
        <div className="mt-6"><EmptyState onReset={reset} /></div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((store) => <StoreCard key={store.id} store={store} />)}
        </div>
      )}
    </section>
  )
}
