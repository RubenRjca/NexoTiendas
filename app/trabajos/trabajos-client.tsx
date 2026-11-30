'use client'
// ── Trabajos — vacantes vigentes de las tiendas de la red ────────
// Toda consulta pública filtra status=active y expires_at > now(): cero
// anuncios viejos. Filtros: búsqueda, estado/ciudad y jornada.
import { useEffect, useMemo, useState } from 'react'
import { ReportFraudButton } from '@/components/report-fraud-button'
import { SecureExternalLink } from '@/components/secure-external-link'
import Link from 'next/link'
import { BadgeCheck, Briefcase, Clock, Loader2, MapPin, MessageCircle, Search, Sparkles } from 'lucide-react'
import { VerifiedBadge } from '@/components/verified-badge'
import { fetchJobs, timeLeft, isRecent } from '@/lib/feed'
import { JOB_JORNADA_LABEL, VE_LOCATIONS, VE_STATES } from '@/lib/constants'
import type { JobPosting, JobJornada } from '@/types'

export function TrabajosClient() {
  const [items, setItems] = useState<JobPosting[] | null>(null)
  const [source, setSource] = useState<'live' | 'demo' | null>(null)
  const [query, setQuery] = useState('')
  const [state_, setState_] = useState('')
  const [city, setCity] = useState('')
  const [jornada, setJornada] = useState<'' | JobJornada>('')
  const [recentOnly, setRecentOnly] = useState(false)

  useEffect(() => {
    fetchJobs().then(({ items, source }) => { setItems(items); setSource(source) })
  }, [])

  const cities = state_ ? (VE_LOCATIONS[state_] ?? []) : []

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (items ?? []).filter((j) => {
      if (state_ && j.state !== state_) return false
      if (city && j.city !== city) return false
      if (jornada && j.jornada !== jornada) return false
      if (recentOnly && !isRecent(j.publishedAt)) return false
      if (!q) return true
      return [j.title, j.description, j.category, j.storeName, j.city, j.state].join(' ').toLowerCase().includes(q)
    })
  }, [items, query, state_, city, jornada, recentOnly])

  const wa = (j: JobPosting) => {
    const text = `Hola ${j.storeName} 👋 Vi su vacante "${j.title}" en Nexo Tiendas y quiero postularme.`
    return `https://wa.me/${j.storeWhatsapp}?text=${encodeURIComponent(text)}`
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header>
        <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold"><Briefcase size={14} aria-hidden /> Bolsa de la red</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Trabajos y Vacantes</h1>
        <p className="mt-1 max-w-2xl text-sm text-noche/70 dark:text-papel/75">Oportunidades publicadas por las tiendas activas de Nexo Tiendas. Cada anuncio tiene caducidad: solo verás vacantes vigentes.</p>
      </header>

      {/* Filtros */}
      <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_repeat(4,minmax(0,1fr))]" role="search" aria-label="Filtrar vacantes">
        <div className="relative">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
          <label htmlFor="jobs-buscar" className="sr-only">Buscar puesto, oficio o tienda</label>
          <input id="jobs-buscar" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar puesto, oficio o tienda…" className="input-base pl-11" />
        </div>
        <select aria-label="Estado" value={state_} onChange={(e) => { setState_(e.target.value); setCity('') }} className="input-base">
          <option value="">Todos los estados</option>
          {VE_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Ciudad" value={city} onChange={(e) => setCity(e.target.value)} className="input-base" disabled={!state_}>
          <option value="">Todas las ciudades</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Jornada" value={jornada} onChange={(e) => setJornada(e.target.value as '' | JobJornada)} className="input-base">
          <option value="">Toda jornada</option>
          {Object.entries(JOB_JORNADA_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <button type="button" aria-pressed={recentOnly} onClick={() => setRecentOnly((v) => !v)} className={`flex h-12 items-center justify-center gap-2 rounded-xl border px-3 font-display text-[11px] font-bold uppercase tracking-wide transition ${recentOnly ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/15 text-noche/70 hover:border-gold dark:border-white/15 dark:text-papel/70'}`}>
          <Sparkles size={14} aria-hidden /> Vacantes recientes
        </button>
      </div>

      {source === 'demo' && (
        <p role="status" className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          Mostrando ejemplos de la red (sin conexión en este momento). Las vacantes reales aparecen cuando el servicio está disponible.
        </p>
      )}

      {items === null ? (
        <div className="flex h-48 items-center justify-center"><Loader2 size={30} className="animate-spin text-naranja dark:text-gold" aria-label="Cargando vacantes" /></div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-noche/20 px-6 py-12 text-center dark:border-white/15">
          <Briefcase size={34} className="mx-auto text-noche/35 dark:text-papel/35" aria-hidden />
          <p className="mt-3 font-display text-base font-bold text-noche dark:text-white">Sin vacantes vigentes con estos filtros</p>
          <p className="mt-1 text-xs text-noche/60 dark:text-papel/60">Prueba quitando filtros o vuelve pronto: las tiendas publican nuevas oportunidades cada semana.</p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {filtered.map((j) => {
            const fresh = isRecent(j.publishedAt)
            return (
              <li key={j.id} className="card flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-noche px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-gold dark:bg-gold dark:text-noche">{JOB_JORNADA_LABEL[j.jornada]}</span>
                  {fresh && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400"><Sparkles size={10} aria-hidden /> Reciente</span>}
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-noche/50 dark:text-papel/50"><Clock size={11} aria-hidden />{timeLeft(j.expiresAt)}</span>
                </div>
                <h2 className="mt-2.5 font-display text-lg font-extrabold leading-snug text-noche dark:text-white">{j.title}</h2>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-noche/75 dark:text-papel/75">{j.description}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-noche/60 dark:text-papel/60">
                  <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden />{j.city}, {j.state}</span>
                  <span className="uppercase tracking-wide">{j.category}</span>
                  {j.salary && <span className="text-naranja dark:text-gold">{j.salary}</span>}
                </p>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-noche/10 pt-4 dark:border-white/10">
                  <div className="min-w-0">
                    <Link href={`/tienda/${j.storeSlug}`} className="inline-flex max-w-full items-center gap-1.5 text-xs font-bold text-naranja transition hover:opacity-80 dark:text-gold">
                      <span className="truncate">{j.storeName}</span>
                      {j.storeVerified && <BadgeCheck size={13} className="shrink-0 text-emerald-500" aria-label="Tienda verificada" />}
                      <VerifiedBadge tier={j.storeTier ?? (j.storeVerified ? 'verified' : 'none')} className="shrink-0" />
                    </Link>
                    <p className="text-[10px] text-noche/50 dark:text-papel/50">Quien contrata</p>
                    <div className="mt-1"><ReportFraudButton targetType="job" jobId={j.id} compact /></div>
                  </div>
                  <SecureExternalLink href={wa(j)} className="btn-gold shrink-0 !px-4 !py-2 text-xs" title="Postular por WhatsApp">
                    <MessageCircle size={14} aria-hidden /> Postular
                  </SecureExternalLink>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
