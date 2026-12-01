'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search, X, MapPin, ChevronDown, Loader2, ShieldCheck, Ticket, Navigation, Globe2, LayoutGrid,
  Clock, Store as StoreIcon, Bike, Globe, ArrowUpDown, ArrowUp, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { COUNTRIES, countryByCode, regionsOf, citiesOf, regionLabelOf, haversineKm } from '@/lib/geo'
import { CATEGORY_ICONS, CATEGORY_LABELS, CATEGORY_TINTS } from '@/features/stores/category-meta'
import { COMMON_ZONES } from '@/lib/constants'
import { filterStores, type StoreFilters, type StoreSort } from '@/features/stores/search'
import { ALL_SERVICE_MODES, SERVICE_MODE_LABEL } from '@/lib/opening-hours'
import { useDeviceExperience } from '@/components/use-device-experience'
import { useRef } from 'react'
import type { CategoryId, ServiceMode, Store } from '@/types'
import { StoreCard } from '@/components/store-card'
import { EmptyState } from '@/components/empty-state'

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
  const [openNowOnly, setOpenNowOnly] = useState(false)
  const [serviceMode, setServiceMode] = useState<ServiceMode | 'all'>('all')
  const [letter, setLetter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<StoreSort>('relevance')
  const [winStart, setWinStart] = useState(0)
  const [pending, setPending] = useState(false)
  const exp = useDeviceExperience()
  const appMode = exp === 'app_installed'
  const resultsRef = useRef<HTMLDivElement>(null)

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

  // Prefill desde ?q= (enlaces SearchAction / campañas) y ?cupones=1 (acceso "Cupones" en la app)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')
    if (q) setQuery(q.slice(0, 120))
    if (params.get('cupones') === '1') setCouponOnly(true)
  }, [])

  // Indicador de carga breve para que el filtrado se sienta intencional
  useEffect(() => {
    if (!pending) return
    const t = window.setTimeout(() => setPending(false), 180)
    return () => window.clearTimeout(t)
  }, [pending])
  const touch = () => setPending(true)

  const goListTop = useCallback(() => {
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  // Ventana deslizante de ~6 tiendas (solo app instalada): reiniciar al cambiar filtros
  const filterKey = `${query}|${country}|${state}|${city}|${zone}|${category}|${verifiedOnly}|${couponOnly}|${near}|${radiusKm}|${openNowOnly}|${serviceMode}|${letter}|${sortBy}`
  useEffect(() => { setWinStart(0) }, [filterKey])

  const countryDef = countryByCode(country)
  const regions = regionsOf(country)
  const cities = state === 'all' ? [] : citiesOf(country, state)

  const startNearMe = useCallback(async () => {
    if (near === 'on') {
      setNear('off'); setUserCoords(null); setRadiusKm('all'); setGeoNotice(null); return
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setNear('unavailable')
      setGeoNotice('Tu dispositivo o navegador no permite geolocalización. Elige tu ciudad o zona abajo.')
      return
    }
    setNear('loading')
    setGeoNotice(null)
    // Estado del permiso ANTES de pedirlo (si el navegador lo expone)
    let perm: 'granted' | 'denied' | 'prompt' = 'prompt'
    try {
      const status = await navigator.permissions?.query({ name: 'geolocation' as PermissionName })
      if (status?.state === 'granted') perm = 'granted'
      else if (status?.state === 'denied') perm = 'denied'
    } catch { /* navegadores sin Permissions API: asumir 'prompt' (el navegador decide) */ }
    if (perm === 'denied') {
      setNear('denied')
      setGeoNotice('Permiso de ubicación denegado. Actívalo en el candado de la barra de direcciones → Permisos → Ubicación → Permitir (o en Ajustes del sistema) y vuelve a tocar «Cerca de mí». También puedes elegir tu ciudad/zona abajo.')
      return
    }
    // 'granted' → sin popup; 'prompt' → el navegador pide el permiso al instante
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setNear('on')
        setGeoNotice('Ordenado por cercanía a tu ubicación actual.')
      },
      (err) => {
        if (err.code === 1) {
          setNear('denied')
          setGeoNotice('Permiso denegado. Actívalo en el candado de la barra de direcciones → Ubicación → Permitir y vuelve a tocar «Cerca de mí», o elige tu ciudad/zona abajo.')
        } else {
          setNear('unavailable')
          setGeoNotice('No pudimos obtener tu ubicación. Elige tu ciudad o zona abajo.')
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }, [near])

  const filters: StoreFilters = useMemo(
    () => ({ query, country, state, city, zone, category, verifiedOnly, openNowOnly, serviceMode, letter, sortBy }),
    [query, country, state, city, zone, category, verifiedOnly, openNowOnly, serviceMode, letter, sortBy],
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
  // v6 · Ventana acotada (~6 tiendas) en la app instalada
  const WINDOW = 6
  const winEnd = Math.min(winStart + WINDOW, results.length)
  const visibleResults = appMode ? results.slice(winStart, winEnd) : results
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

  const reset = () => {
    setQuery(''); setCountry('VE'); setState('all'); setCity('all'); setZone('all'); setCategory('all')
    setVerifiedOnly(false); setCouponOnly(false); setNear('off'); setUserCoords(null); setRadiusKm('all'); setGeoNotice(null)
    setOpenNowOnly(false); setServiceMode('all'); setLetter('all'); setSortBy('relevance'); setWinStart(0); touch(); goListTop()
  }

  const hasFilters =
    query.trim() !== '' || country !== 'VE' || state !== 'all' || city !== 'all' || zone !== 'all' ||
    category !== 'all' || verifiedOnly || couponOnly || near === 'on' ||
    openNowOnly || serviceMode !== 'all' || letter !== 'all' || sortBy !== 'relevance'

  return (
    <section id="explorar" aria-labelledby="explorar-title" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="explorar-title" className="section-title">{appMode ? 'Explorar Tiendas' : 'Explora la red'}</h2>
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

      {/* Cerca de mí inteligente (Vista App Instalada): debajo del encabezado */}
      {appMode && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => void startNearMe()}
            aria-pressed={near === 'on'}
            aria-busy={near === 'loading'}
            className={`flex w-full items-center justify-center gap-3 rounded-2xl border-2 px-4 py-4 font-display text-base font-extrabold tracking-tight transition sm:text-lg ${
              near === 'on'
                ? 'border-sky-500 bg-sky-500/15 text-sky-700 ring-2 ring-sky-500 dark:text-sky-300'
                : near === 'denied' || near === 'unavailable'
                  ? 'border-amber-500/50 bg-amber-500/10 text-amber-800 hover:border-amber-500 dark:text-amber-300'
                  : 'border-sky-500/40 bg-sky-500/5 text-sky-700 hover:border-sky-500 hover:bg-sky-500/10 dark:text-sky-300'
            }`}
          >
            {near === 'loading'
              ? <Loader2 size={22} aria-hidden className="animate-spin" />
              : <Navigation size={22} aria-hidden className={near === 'on' ? 'fill-sky-500/30' : ''} />}
            {near === 'on'
              ? 'Cerca de mí · activado'
              : near === 'denied'
                ? 'Cerca de mí · permiso denegado'
                : 'Cerca de mí'}
            {near === 'on' && <span className="text-xs font-bold normal-case opacity-75">(tocar para desactivar)</span>}
          </button>
          {near === 'on' && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Radio de distancia">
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
          {geoNotice && <p role="status" className="mt-2 text-[11px] font-semibold text-sky-700 dark:text-sky-300">{geoNotice}</p>}
        </div>
      )}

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
      <div className={appMode ? 'mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3' : 'mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4'}>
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
        {!appMode && (
          <button
            type="button"
            onClick={() => void startNearMe()}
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
        )}
        {!appMode && near === 'on' && (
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
        {!appMode && geoNotice && <p role="status" className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 sm:col-span-4">{geoNotice}</p>}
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

      {!appMode && (
      <>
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
          onClick={() => { setCouponOnly((v) => !v); touch(); goListTop() }}
          aria-pressed={couponOnly}
          className={`inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-4 py-2 text-xs font-bold transition ${
            couponOnly
              ? 'border-gold bg-gold/15 text-amber-700 ring-2 ring-gold dark:text-gold'
              : 'border-noche/15 text-noche/70 hover:border-gold hover:text-amber-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-gold'
          }`}
        >
          <Ticket size={15} aria-hidden /> Con cupones activos{coupons.length > 0 && <span className="rounded-full bg-gold/25 px-1.5 text-[10px] font-extrabold">{coupons.length}</span>}
        </button>
        <button
          type="button"
          onClick={() => { setOpenNowOnly((v) => !v); touch(); goListTop() }}
          aria-pressed={openNowOnly}
          className={`inline-flex w-fit items-center gap-2 justify-self-start rounded-full border px-4 py-2 text-xs font-bold transition ${
            openNowOnly
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500 dark:text-emerald-300'
              : 'border-noche/15 text-noche/70 hover:border-emerald-500 hover:text-emerald-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-emerald-300'
          }`}
        >
          <Clock size={15} aria-hidden /> Abierto ahora
        </button>
      </div>
      </>
      )}

      {!appMode && (
      <>
      {/* Modalidad de atención (combinable con el resto) */}
      <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por modalidad de atención">
        <span className="text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Modalidad:</span>
        {ALL_SERVICE_MODES.map((m) => {
          const Icon = m === 'physical' ? StoreIcon : m === 'delivery' ? Bike : Globe
          const active = serviceMode === m
          return (
            <button
              key={m}
              type="button"
              onClick={() => { setServiceMode(active ? 'all' : m); touch(); goListTop() }}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11px] font-bold transition ${
                active
                  ? 'border-violet-500 bg-violet-500/15 text-violet-700 ring-2 ring-violet-500 dark:text-violet-300'
                  : 'border-noche/15 text-noche/70 hover:border-violet-500 hover:text-violet-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-violet-300'
              }`}
            >
              <Icon size={13} aria-hidden /> {SERVICE_MODE_LABEL[m]}
            </button>
          )
        })}
      </div>
      </>
      )}

      {appMode && (
        <div className="scrollbar-none -mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtros rápidos y modalidad de atención">
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Filtros</span>
          {/* Zona */}
          <div className="relative w-36 shrink-0">
            <label htmlFor="filtro-zona-app" className="sr-only">Zona o sector</label>
            <input
              id="filtro-zona-app"
              list="zonas-sugeridas-app"
              value={zone === 'all' ? '' : zone}
              onChange={(e) => { setZone(e.target.value.trim() === '' ? 'all' : e.target.value); touch() }}
              placeholder="Zona…"
              className="input-base !h-10 !rounded-full !px-4 !py-2 !text-xs"
            />
            <datalist id="zonas-sugeridas-app">{COMMON_ZONES.map((z) => <option key={z} value={z} />)}</datalist>
          </div>
          {/* Solo verificadas */}
          <button
            type="button"
            onClick={() => { setVerifiedOnly((v) => !v); touch() }}
            aria-pressed={verifiedOnly}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[11px] font-bold transition ${
              verifiedOnly
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500 dark:text-emerald-300'
                : 'border-noche/15 text-noche/70 dark:border-white/15 dark:text-papel/70'
            }`}
          >
            <ShieldCheck size={13} aria-hidden /> Verificadas
          </button>
          {/* Con cupones */}
          <button
            type="button"
            onClick={() => { setCouponOnly((v) => !v); touch(); goListTop() }}
            aria-pressed={couponOnly}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[11px] font-bold transition ${
              couponOnly
                ? 'border-gold bg-gold/15 text-amber-700 ring-2 ring-gold dark:text-gold'
                : 'border-noche/15 text-noche/70 dark:border-white/15 dark:text-papel/70'
            }`}
          >
            <Ticket size={13} aria-hidden /> Cupones
            {coupons.length > 0 && <span className="rounded-full bg-gold/25 px-1.5 text-[10px] font-extrabold">{coupons.length}</span>}
          </button>
          {/* Abierto ahora */}
          <button
            type="button"
            onClick={() => { setOpenNowOnly((v) => !v); touch(); goListTop() }}
            aria-pressed={openNowOnly}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[11px] font-bold transition ${
              openNowOnly
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 ring-2 ring-emerald-500 dark:text-emerald-300'
                : 'border-noche/15 text-noche/70 dark:border-white/15 dark:text-papel/70'
            }`}
          >
            <Clock size={13} aria-hidden /> Abierto ahora
          </button>
          <span className="h-5 w-px shrink-0 bg-noche/15 dark:bg-white/15" aria-hidden />
          {/* Modalidad (combinable) */}
          {ALL_SERVICE_MODES.map((m) => {
            const Icon = m === 'physical' ? StoreIcon : m === 'delivery' ? Bike : Globe
            const active = serviceMode === m
            return (
              <button
                key={m}
                type="button"
                onClick={() => { setServiceMode(active ? 'all' : m); touch(); goListTop() }}
                aria-pressed={active}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[11px] font-bold transition ${
                  active
                    ? 'border-violet-500 bg-violet-500/15 text-violet-700 ring-2 ring-violet-500 dark:text-violet-300'
                    : 'border-noche/15 text-noche/70 dark:border-white/15 dark:text-papel/70'
                }`}
              >
                <Icon size={13} aria-hidden /> {SERVICE_MODE_LABEL[m]}
              </button>
            )
          })}
        </div>
      )}

      {/* Ordenar + buscador A–Z */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 rounded-xl border border-noche/15 px-3 py-2 text-xs font-bold text-noche/75 dark:border-white/15 dark:text-papel/80">
          <ArrowUpDown size={14} aria-hidden />
          <span className="sr-only">Ordenar resultados</span>
          <select
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value as StoreSort); touch() }}
            aria-label="Ordenar resultados"
            className="bg-transparent font-bold outline-none [&>option]:text-noche dark:[&>option]:text-noche"
          >
            <option value="relevance">Ordenar: recomendadas</option>
            <option value="reviews">Mejores reseñas</option>
            <option value="name">Nombre A–Z</option>
          </select>
        </label>
        <div className="scrollbar-none -mx-1 flex max-w-full gap-1 overflow-x-auto px-1" role="group" aria-label="Filtrar por inicial del nombre">
          <button
            type="button"
            onClick={() => { setLetter('all'); touch(); goListTop() }}
            aria-pressed={letter === 'all'}
            className={`h-8 shrink-0 rounded-lg border px-2.5 text-[11px] font-extrabold transition ${
              letter === 'all' ? 'border-gold bg-gold text-noche' : 'border-noche/15 text-noche/65 hover:border-gold dark:border-white/15 dark:text-papel/65'
            }`}
          >
            Todas
          </button>
          {LETTERS.map((l) => {
            const active = letter === l.toLowerCase()
            return (
              <button
                key={l}
                type="button"
                onClick={() => { setLetter(active ? 'all' : l.toLowerCase()); touch(); goListTop() }}
                aria-pressed={active}
                aria-label={`Nombres que empiezan con ${l}`}
                className={`h-8 w-8 shrink-0 rounded-lg border text-[11px] font-extrabold transition ${
                  active ? 'border-gold bg-gold text-noche' : 'border-noche/15 text-noche/65 hover:border-gold dark:border-white/15 dark:text-papel/65'
                }`}
              >
                {l}
              </button>
            )
          })}
        </div>
      </div>

      {/* Resultados */}
      <div ref={resultsRef} className="scroll-mt-24" aria-live="polite">
        {results.length === 0 ? (
          <div className="mt-6"><EmptyState onReset={reset} /></div>
        ) : (
          <>
            <div className="nexo-results mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleResults.map((store) => (
                <StoreCard
                  key={store.id}
                  store={store}
                  couponLabel={couponBySlug.get(store.slug) ?? null}
                  distanceKm={near === 'on' ? distanceOf(store) : null}
                />
              ))}
            </div>
            {/* v6 · Indicador discreto de ventana + navegación (app instalada) */}
            {appMode && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-noche/10 bg-noche/[0.03] px-4 py-3 dark:border-white/10 dark:bg-white/5">
                <p className="text-[11px] font-bold text-noche/70 dark:text-papel/70">
                  Mostrando {winStart + 1}–{winEnd} de {results.length} tiendas
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { setWinStart((v) => Math.max(0, v - WINDOW)); goListTop() }}
                    disabled={winStart === 0}
                    className="inline-flex items-center gap-1 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche/75 transition enabled:hover:border-gold enabled:hover:text-noche disabled:opacity-35 dark:border-white/15 dark:text-papel/75"
                    aria-label="Ver tiendas anteriores"
                  >
                    <ChevronLeft size={14} aria-hidden /> Anteriores
                  </button>
                  <button
                    type="button"
                    onClick={() => { setWinStart((v) => Math.min(Math.max(0, results.length - WINDOW), v + WINDOW)); goListTop() }}
                    disabled={winEnd >= results.length}
                    className="inline-flex items-center gap-1 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche/75 transition enabled:hover:border-gold enabled:hover:text-noche disabled:opacity-35 dark:border-white/15 dark:text-papel/75"
                    aria-label="Ver las siguientes 6 tiendas"
                  >
                    Siguientes <ChevronRight size={14} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setWinStart(0); goListTop() }}
                    className="inline-flex items-center gap-1 rounded-xl bg-noche px-3 py-2 text-[11px] font-bold text-papel transition hover:brightness-110 dark:bg-gold dark:text-noche"
                    aria-label="Volver al inicio de la lista"
                  >
                    <ArrowUp size={14} aria-hidden /> Inicio
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
