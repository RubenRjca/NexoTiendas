'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search, X, MapPin, ChevronDown, Loader2, ShieldCheck, Ticket, Navigation, Globe2,
  Shirt, UtensilsCrossed, Wrench, Smartphone, ShoppingBasket, HeartPulse, Cog, Shapes, LayoutGrid,
} from 'lucide-react'
import { COUNTRIES, countryByCode, regionsOf, citiesOf, regionLabelOf, haversineKm } from '@/lib/geo'
import { COMMON_ZONES } from '@/lib/constants'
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
const GEO_STORAGE_KEY = 'nexo:geo-v4'
const RADII = [
  { id: 'all', label: 'Todos' },
  { id: '2', label: '≤ 2 km' },
  { id: '5', label: '≤ 5 km' },
  { id: '10', label: '≤ 10 km' },
] as const

interface ActiveCoupon { couponId: string; storeSlug: string; label: string }

type NearState = 'off' | 'loading' | 'on' | 'denied' | 'unavailable'

/** Explorador principal v4: buscador + geolocalización multi-país + "Cerca de mí" + cupones. */
export function HomeExplorer({ stores }: { stores: Store[] }) {
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState<string>('VE')
  const [state, setState] = useState<string>('all')
  const [city, setCity] = useState<string>('all')
  const [zone, setZone] = useState<string>('all')
  const [category, setCategory] = useState<CategoryId | 'all'>('all')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [couponOnly, setCouponOnly] = useState(false)
  const [coupons, setCoupons] = useState<ActiveCoupon[]>([])
  const [near, setNear] = useState<NearState>('off')
  const [geoNotice, setGeoNotice] = useState<string | null>(null)
  const [radiusKm, setRadiusKm] = useState<'all' | '2' | '5' | '10'>('all')
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [pending, setPending] = useState(false)

  // v4: detección automática de ubicación (cabeceras Vercel) con respeto a la elección guardada
  useEffect(() => {
    let stored: { country?: string; region?: string; city?: string } | null = null
    try {
      const raw = window.localStorage.getItem(GEO_STORAGE_KEY)
      if (raw) stored = JSON.parse(raw) as { country?: string; region?: string; city?: string }
    } catch {
      stored = null
    }
    if (stored?.country && countryByCode(stored.country)) {
      setCountry(stored.country)
      if (stored.region) setState(stored.region)
      if (stored.city) setCity(stored.city)
      return
    }
    fetch('/api/geo')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const det = data?.detected as { country?: string; region?: string | null; city?: string | null } | null
        if (!det?.country) return
        const def = countryByCode(det.country)
        if (!def) return
        setCountry(def.code)
        const regions = regionsOf(def.code)
        // Match laxo región/ciudad de Vercel contra nuestras listas (si aplica)
        if (det.region) {
          const hitR = regions.find((r) => r.toLowerCase() === det.region!.toLowerCase())
          if (hitR) setState(hitR)
        }
        if (det.city && det.region) {
          const cities = citiesOf(def.code, det.region)
          const hitC = cities.find((c) => c.toLowerCase() === det.city!.toLowerCase())
          if (hitC) setCity(hitC)
        }
      })
      .catch(() => { /* sin detección: se usa VE por defecto */ })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Guardar la preferencia del visitante
  useEffect(() => {
    try {
      window.localStorage.setItem(GEO_STORAGE_KEY, JSON.stringify({ country, region: state === 'all' ? undefined : state, city: city === 'all' ? undefined : city }))
    } catch {
      /* noop */
    }
  }, [country, state, city])

  // Cupones activos (ligero, no bloquea)
  useEffect(() => {
    fetch('/api/coupons/active', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.ok && Array.isArray(data.items)) setCoupons(data.items as ActiveCoupon[]) })
      .catch(() => setCoupons([]))
  }, [])

  const couponBySlug = useMemo(() => {
    const m = new Map<string, string>()
    for (const c of coupons) if (!m.has(c.storeSlug)) m.set(c.storeSlug, c.label)
    return m
  }, [coupons])

  // Prefill desde ?q= (enlaces SearchAction / campañas)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) setQuery(q.slice(0, 120))
  }, [])

  // Indicador de carga breve para que el filtrado se sienta intencional
  useEffect(() => {
    if (!pending) return
    const t = window.setTimeout(() => setPending(false), 180)
    return () => window.clearTimeout(t)
  }, [pending])
  const touch = () => setPending(true)

  const countryDef = countryByCode(country)
  const regions = regionsOf(country)
  const cities = state === 'all' ? [] : citiesOf(country, state)

  const startNearMe = useCallback(() => {
    if (near === 'on') {
      setNear('off'); setUserCoords(null); setRadiusKm('all'); setGeoNotice(null); return
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setNear('unavailable')
      setGeoNotice('Tu dispositivo/navegador no permite geolocalización. Puedes elegir tu ciudad arriba.')
      return
    }
    setNear('loading')
    setGeoNotice(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setNear('on')
        setGeoNotice('Ordenado por cercanía a tu ubicación actual.')
      },
      (err) => {
        setNear(err.code === 1 ? 'denied' : 'unavailable')
        setGeoNotice(err.code === 1
          ? 'Permiso de ubicación denegado. Actívalo en tu navegador o elige tu ciudad arriba.'
          : 'No pudimos obtener tu ubicación. Elige tu ciudad arriba.')
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }, [near])

  const filters: StoreFilters = useMemo(
    () => ({ query, country, state, city, zone, category, verifiedOnly }),
    [query, country, state, city, zone, category, verifiedOnly],
  )

  const distanceOf = useCallback(
    (s: Store): number | null => {
      if (!userCoords || typeof s.lat !== 'number' || typeof s.lng !== 'number') return null
      return haversineKm(userCoords.lat, userCoords.lng, s.lat, s.lng)
    },
    [userCoords],
  )

  const results = useMemo(() => {
    let list = filterStores(stores, filters)
    if (couponOnly) list = list.filter((s) => couponBySlug.has(s.slug))
    if (near === 'on' && userCoords) {
      const limit = radiusKm === 'all' ? null : Number(radiusKm)
      list = list
        .map((s) => ({ s, d: distanceOf(s) }))
        .filter(({ d }) => limit === null || (d !== null && d <= limit))
        .sort((a, b) => (a.d ?? Number.POSITIVE_INFINITY) - (b.d ?? Number.POSITIVE_INFINITY))
        .map(({ s }) => s)
    }
    return list
  }, [stores, filters, couponOnly, couponBySlug, near, userCoords, radiusKm, distanceOf])
  const featuredCount = results.filter((s) => s.plan !== 'basico').length

  const reset = () => {
    setQuery(''); setCountry('VE'); setState('all'); setCity('all'); setZone('all'); setCategory('all')
    setVerifiedOnly(false); setCouponOnly(false); setNear('off'); setUserCoords(null); setRadiusKm('all'); setGeoNotice(null); touch()
  }

  const hasFilters =
    query.trim() !== '' || country !== 'VE' || state !== 'all' || city !== 'all' || zone !== 'all' ||
    category !== 'all' || verifiedOnly || couponOnly || near === 'on'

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

      {/* Geolocalización: País → Región → Ciudad + Cerca de mí */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
        <div className="relative">
          <label htmlFor="filtro-pais" className="sr-only">País</label>
          <Globe2 size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
          <select
            id="filtro-pais"
            value={country}
            onChange={(e) => { setCountry(e.target.value); setState('all'); setCity('all'); touch() }}
            className="input-base appearance-none pl-11 pr-10"
          >
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
        </div>
        <div className="relative">
          <label htmlFor="filtro-estado" className="sr-only">{regionLabelOf(country)}</label>
          <MapPin size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
          <select id="filtro-estado" value={state} onChange={(e) => { setState(e.target.value); setCity('all'); touch() }} className="input-base appearance-none pl-11 pr-10">
            <option value="all">Todos ({regionLabelOf(country).toLowerCase()}s)</option>
            {regions.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
        </div>
        <div className="relative">
          <label htmlFor="filtro-ciudad" className="sr-only">Ciudad</label>
          <select id="filtro-ciudad" value={city} disabled={state === 'all'} onChange={(e) => { setCity(e.target.value); touch() }} className="input-base appearance-none pr-10 disabled:opacity-50">
            <option value="all">{state === 'all' ? 'Primero elige una región' : 'Todas las ciudades'}</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
        </div>
        <button
          type="button"
          onClick={startNearMe}
          aria-pressed={near === 'on'}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold uppercase tracking-wide transition ${
            near === 'on'
              ? 'border-sky-500 bg-sky-500/15 text-sky-700 ring-2 ring-sky-500 dark:text-sky-300'
              : 'border-noche/15 text-noche/70 hover:border-sky-500 hover:text-sky-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-sky-300'
          }`}
        >
          {near === 'loading' ? <Loader2 size={14} aria-hidden className="animate-spin" /> : <Navigation size={14} aria-hidden />}
          Cerca de mí
        </button>
        {near === 'on' && (
          <div className="flex flex-wrap items-center gap-1.5 sm:col-span-4" role="group" aria-label="Radio de distancia">
            <span className="text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Radio:</span>
            {RADII.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRadiusKm(r.id)}
                aria-pressed={radiusKm === r.id}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                  radiusKm === r.id ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300' : 'border-noche/15 text-noche/60 hover:border-sky-500 dark:border-white/15 dark:text-papel/60'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
        {geoNotice && <p role="status" className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 sm:col-span-4">{geoNotice}</p>}
      </div>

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

      {/* Zona + toggles rápidos */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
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
          className={`inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-4 py-2 text-xs font-bold transition ${
            verifiedOnly
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500 dark:border-emerald-400 dark:text-emerald-300'
              : 'border-noche/15 text-noche/70 hover:border-emerald-500 hover:text-emerald-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-emerald-300'
          }`}
        >
          <ShieldCheck size={15} aria-hidden /> Solo tiendas verificadas
        </button>
        <button
          type="button"
          onClick={() => { setCouponOnly((v) => !v); touch() }}
          aria-pressed={couponOnly}
          className={`inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-4 py-2 text-xs font-bold transition ${
            couponOnly
              ? 'border-gold bg-gold/15 text-amber-700 ring-2 ring-gold dark:text-gold'
              : 'border-noche/15 text-noche/70 hover:border-gold hover:text-amber-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-gold'
          }`}
        >
          <Ticket size={15} aria-hidden /> Con cupones activos{coupons.length > 0 && <span className="rounded-full bg-gold/25 px-1.5 text-[10px] font-extrabold">{coupons.length}</span>}
        </button>
      </div>

      {/* Resultados */}
      {results.length === 0 ? (
        <div className="mt-6"><EmptyState onReset={reset} /></div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((store) => (
            <StoreCard
              key={store.id}
              store={store}
              couponLabel={couponBySlug.get(store.slug) ?? null}
              distanceKm={near === 'on' ? distanceOf(store) : null}
            />
          ))}
        </div>
      )}
    </section>
  )
}
