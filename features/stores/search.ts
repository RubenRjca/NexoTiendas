// ── Motor de búsqueda, filtros y ranking de tiendas ─────────────
// 100% determinista y sin dependencias: la app funciona offline y en el
// primer render. Estrategia:
//   match  = todos los tokens de la consulta deben aparecer en el texto
//            combinado (nombre, oferta, descripción, categoría, etiquetas,
//            ciudad, estado, zona, dirección) normalizado sin tildes.
//   rank   = plan (VIP > Destacado > Básico) + prioridad manual + rating.
import { normalizeForSearch } from '@/lib/validation'
import { PLAN_WEIGHT } from '@/lib/constants'
import { openState } from '@/lib/opening-hours'
import type { CategoryId, ServiceMode, Store } from '@/types'

export type StoreSort = 'relevance' | 'reviews' | 'name'

export interface StoreFilters {
  query: string
  /** País (ISO 3166-1 alpha-2). 'all' = toda la red */
  country?: string | 'all'
  state: string | 'all'
  city: string | 'all'
  zone: string | 'all'
  category: CategoryId | 'all'
  verifiedOnly?: boolean
  couponOnly?: boolean
  /** Solo tiendas abiertas en este momento */
  openNowOnly?: boolean
  /** Modalidad de atención */
  serviceMode?: ServiceMode | 'all'
  /** Letra inicial del nombre (buscador A–Z). 'all' = todas */
  letter?: string | 'all'
  /** Orden: relevance (planes), reviews (mejores reseñas), name (A–Z) */
  sortBy?: StoreSort
}

export const EMPTY_FILTERS: StoreFilters = {
  query: '',
  state: 'all',
  city: 'all',
  zone: 'all',
  category: 'all',
  verifiedOnly: false,
}

const haystackOf = (s: Store): string =>
  normalizeForSearch(
    [
      s.name, s.offer, s.description, s.category, s.state, s.city, s.zone,
      s.address, s.tags.join(' '),
      s.verified ? 'verificado verificada' : '',
      (s.verifiedTier ?? (s.verified ? 'verified' : 'none')) === 'physical' ? 'física auditada fisica auditada local comprobado' : '',
    ].join(' '),
  )

/** Puntúa la relevancia textual (0 si no coincide). */
function textScore(s: Store, tokens: string[]): number {
  const hay = haystackOf(s)
  let score = 0
  for (const token of tokens) {
    if (!hay.includes(token)) return 0
    // Peso extra si el token aparece en el nombre
    if (normalizeForSearch(s.name).includes(token)) score += 40
    else if (s.tags.some((t) => normalizeForSearch(t).includes(token))) score += 22
    else if (normalizeForSearch(s.offer).includes(token)) score += 18
    else score += 10
  }
  return score
}

export function filterStores(stores: Store[], filters: StoreFilters): Store[] {
  const tokens = normalizeForSearch(filters.query).split(' ').filter(Boolean)

  return stores
    .filter((s) => s.active && (s.status ?? 'active') === 'active')
    .filter((s) => !filters.country || filters.country === 'all' || (s.countryCode ?? 'VE') === filters.country)
    .filter((s) => (filters.verifiedOnly ? s.verified : true))
    .filter((s) => (filters.openNowOnly ? openState(s.openingHours)?.status === 'open' : true))
    .filter((s) => {
      const mode = filters.serviceMode ?? 'all'
      if (mode === 'all') return true
      return (s.serviceModes ?? ['physical']).includes(mode)
    })
    .filter((s) => {
      const letter = filters.letter ?? 'all'
      if (letter === 'all') return true
      const normalized = normalizeForSearch(s.name).replace(/^(la|el|los|las)\s+/, '')
      return normalized.startsWith(letter)
    })
    .filter((s) => (filters.category === 'all' ? true : s.category === filters.category))
    .filter((s) => (filters.state === 'all' ? true : s.state === filters.state))
    .filter((s) => (filters.city === 'all' ? true : s.city === filters.city))
    .filter((s) => {
      if (filters.zone === 'all') return true
      const z = normalizeForSearch(filters.zone)
      return normalizeForSearch(s.zone).includes(z) || normalizeForSearch(s.address).includes(z)
    })
    .map((s) => ({ s, text: tokens.length ? textScore(s, tokens) : 1 }))
    .filter(({ text }) => text > 0)
    .sort((a, b) => {
      const sortBy = filters.sortBy ?? 'relevance'
      if (sortBy === 'name') return a.s.name.localeCompare(b.s.name, 'es')
      if (sortBy === 'reviews') {
        return b.s.rating - a.s.rating || b.s.reviews - a.s.reviews || PLAN_WEIGHT[b.s.plan] - PLAN_WEIGHT[a.s.plan]
      }
      const planA = PLAN_WEIGHT[a.s.plan]
      const planB = PLAN_WEIGHT[b.s.plan]
      if (planA !== planB) return planB - planA // VIP/Destacado siempre primero
      if (b.s.priority !== a.s.priority) return b.s.priority - a.s.priority
      if (b.text !== a.text) return b.text - a.text
      if (b.s.rating !== a.s.rating) return b.s.rating - a.s.rating
      return b.s.reviews - a.s.reviews
    })
    .map(({ s }) => s)
}

/** Destacados de portada (VIP y Destacado), ordenados por plan y prioridad. */
export function featuredStores(stores: Store[]): Store[] {
  return stores
    .filter((s) => s.active && (s.status ?? 'active') === 'active' && s.plan !== 'basico')
    .sort((a, b) => PLAN_WEIGHT[b.plan] - PLAN_WEIGHT[a.plan] || b.priority - a.priority || b.rating - a.rating)
}

/** Ciudades disponibles para un estado (para el selector dependiente). */
export function citiesOf(stores: Store[], state: string): string[] {
  return [...new Set(stores.filter((s) => s.state === state).map((s) => s.city))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
}

export function monogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? '?'
  const second = parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? ''
  return (first + second).toUpperCase()
}
