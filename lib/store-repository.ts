// ── Persistencia de tiendas para /admin (servidor) ───────────────
// Backend 1 (recomendado): Supabase con SERVICE ROLE key — solo en servidor,
//   jamás en el cliente. Respeta RLS (la service key la salta por diseño).
// Backend 2 (fallback): copia en memoria de los datos semilla. Permite probar
//   el panel en local/preview, pero los cambios NO persisten (Vercel es
//   efímero). Se informa al admin con `backend: 'memory'`.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SEED_STORES } from '@/features/stores/seed-data'
import { parseOpeningHours, parseServiceModes } from '@/lib/opening-hours'
import type { Store } from '@/types'

export type RepoBackend = 'supabase' | 'memory'

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export const backend: RepoBackend = url && serviceKey ? 'supabase' : 'memory'

function serviceClient(): SupabaseClient | null {
  if (backend !== 'supabase') return null
  return createClient(url as string, serviceKey as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// Fallback en memoria (por proceso)
let memoryStores: Store[] | null = null
const memInit = () => (memoryStores ??= SEED_STORES.map((s) => ({ ...s })))

const mapRow = (r: Record<string, unknown>): Store => ({
  id: String(r.id),
  slug: String(r.slug ?? r.id),
  name: String(r.name ?? ''),
  countryCode: String(r.country_code ?? 'VE'),
  currency: String(r.currency ?? 'VES'),
  lat: r.lat === null || r.lat === undefined ? null : Number(r.lat),
  lng: r.lng === null || r.lng === undefined ? null : Number(r.lng),
  offer: String(r.offer ?? ''),
  description: String(r.description ?? ''),
  category: String(r.category ?? 'otros') as Store['category'],
  state: String(r.state ?? ''),
  city: String(r.city ?? ''),
  zone: String(r.zone ?? ''),
  address: String(r.address ?? ''),
  phone: String(r.phone ?? ''),
  whatsapp: String(r.whatsapp ?? ''),
  url: r.url ? String(r.url) : '',
  plan: (r.plan as Store['plan']) ?? 'basico',
  priority: Number(r.priority ?? 0),
  active: Boolean(r.active ?? true),
  rating: Number(r.rating ?? 5),
  reviews: Number(r.reviews ?? 0),
  since: Number(r.since ?? new Date().getFullYear()),
  hours: String(r.hours ?? ''),
  openingHours: parseOpeningHours(r.opening_hours),
  serviceModes: parseServiceModes(r.service_modes),
  verified: Boolean(r.verified ?? false),
  verifiedAt: (r.verified_at ?? r.verifiedAt ?? null) as string | null,
  verifiedTier: (['none', 'verified', 'physical'].includes(String(r.verification_tier))
    ? r.verification_tier
    : (r.verified ? 'verified' : 'none')) as Store['verifiedTier'],
  status: (['active', 'pending_review', 'suspended'].includes(String(r.status))
    ? r.status
    : (r.active === false ? 'suspended' : 'active')) as Store['status'],
  suspendedAt: (r.suspended_at ?? null) as string | null,
  suspendedReason: (r.suspended_reason ?? null) as string | null,
  originType: (r.origin_type === 'web_client' ? 'web_client' : 'app_direct') as Store['originType'],
  instagram: (r.instagram ?? null) as string | null,
  tiktok: (r.tiktok ?? null) as string | null,
  facebook: (r.facebook ?? null) as string | null,
  photos: Array.isArray(r.photos) ? (r.photos as Store['photos']) : [],
  tags: Array.isArray(r.tags) ? (r.tags as string[]).map(String) : [],
  logoColor: String(r.logo_color ?? r.logoColor ?? '#7C3AED'),
  logoUrl: (r.logo_url ?? r.logoUrl ?? null) as string | null,
})

const toRow = (s: Partial<Store>) => ({
  ...(s.countryCode !== undefined && { country_code: s.countryCode }),
  ...(s.currency !== undefined && { currency: s.currency }),
  ...(s.lat !== undefined && { lat: s.lat }),
  ...(s.lng !== undefined && { lng: s.lng }),
  ...(s.slug !== undefined && { slug: s.slug }),
  ...(s.name !== undefined && { name: s.name }),
  ...(s.offer !== undefined && { offer: s.offer }),
  ...(s.description !== undefined && { description: s.description }),
  ...(s.category !== undefined && { category: s.category }),
  ...(s.state !== undefined && { state: s.state }),
  ...(s.city !== undefined && { city: s.city }),
  ...(s.zone !== undefined && { zone: s.zone }),
  ...(s.address !== undefined && { address: s.address }),
  ...(s.phone !== undefined && { phone: s.phone }),
  ...(s.whatsapp !== undefined && { whatsapp: s.whatsapp }),
  ...(s.url !== undefined && { url: s.url }),
  ...(s.plan !== undefined && { plan: s.plan }),
  ...(s.priority !== undefined && { priority: s.priority }),
  ...(s.active !== undefined && { active: s.active }),
  ...(s.rating !== undefined && { rating: s.rating }),
  ...(s.reviews !== undefined && { reviews: s.reviews }),
  ...(s.since !== undefined && { since: s.since }),
  ...(s.hours !== undefined && { hours: s.hours }),
  ...(s.openingHours !== undefined && { opening_hours: s.openingHours }),
  ...(s.serviceModes !== undefined && { service_modes: s.serviceModes }),
  ...(s.verified !== undefined && { verified: s.verified }),
  ...(s.verifiedAt !== undefined && { verified_at: s.verifiedAt }),
  ...(s.verifiedTier !== undefined && { verification_tier: s.verifiedTier, verified: s.verifiedTier !== 'none' }),
  ...(s.status !== undefined && { status: s.status, active: s.status === 'active' }),
  ...(s.suspendedReason !== undefined && { suspended_reason: s.suspendedReason ?? null }),
  ...(s.suspendedAt !== undefined && { suspended_at: s.suspendedAt ?? null }),
  ...(s.originType !== undefined && { origin_type: s.originType }),
  ...(s.instagram !== undefined && { instagram: s.instagram || null }),
  ...(s.tiktok !== undefined && { tiktok: s.tiktok || null }),
  ...(s.facebook !== undefined && { facebook: s.facebook || null }),
  ...(s.tags !== undefined && { tags: s.tags }),
  ...(s.logoColor !== undefined && { logo_color: s.logoColor }),
  ...(s.logoUrl !== undefined && { logo_url: s.logoUrl }),
})

export async function listStores(): Promise<{ backend: RepoBackend; stores: Store[] }> {
  const sb = serviceClient()
  if (sb) {
    const { data, error } = await sb.from('stores').select('*').order('plan', { ascending: true }).order('priority', { ascending: false })
    if (error) throw new Error(`Supabase: ${error.message}`)
    return { backend: 'supabase', stores: (data ?? []).map(mapRow) }
  }
  return { backend: 'memory', stores: [...memInit()] }
}

export async function createStore(input: Omit<Store, 'id'>): Promise<{ backend: RepoBackend; store: Store }> {
  const sb = serviceClient()
  if (sb) {
    const { data, error } = await sb.from('stores').insert(toRow(input)).select('*').single()
    if (error) throw new Error(`Supabase: ${error.message}`)
    return { backend: 'supabase', store: mapRow(data) }
  }
  const list = memInit()
  const store: Store = { ...input, id: `mem-${Date.now().toString(36)}` }
  list.push(store)
  return { backend: 'memory', store }
}

export async function updateStore(id: string, patch: Partial<Omit<Store, 'id'>>): Promise<{ backend: RepoBackend; store?: Store }> {
  const p = { ...patch }
  // Mantener verified_at coherente con el nivel de confianza
  if (p.verifiedTier !== undefined) {
    const becomesVerified = p.verifiedTier !== 'none'
    p.verified = becomesVerified
    p.verifiedAt = becomesVerified ? (p.verifiedAt ?? new Date().toISOString()) : null
    if (p.verifiedTier === 'physical') p.verifiedAt = p.verifiedAt ?? new Date().toISOString()
  } else if (p.verified !== undefined) {
    p.verifiedAt = p.verified ? (p.verifiedAt ?? new Date().toISOString()) : null
    p.verifiedTier = p.verified ? (p.verifiedTier ?? 'verified') : 'none'
  }
  // Coherencia de estado: active ↔ status
  if (p.status !== undefined) {
    p.active = p.status === 'active'
    if (p.status === 'suspended') p.suspendedAt = p.suspendedAt ?? new Date().toISOString()
  } else if (p.active === false) {
    p.status = 'suspended'
    p.suspendedAt = p.suspendedAt ?? new Date().toISOString()
  }
  const sb = serviceClient()
  if (sb) {
    const { data, error } = await sb.from('stores').update(toRow(p)).eq('id', id).select('*').maybeSingle()
    if (error) throw new Error(`Supabase: ${error.message}`)
    return { backend: 'supabase', store: data ? mapRow(data) : undefined }
  }
  const list = memInit()
  const idx = list.findIndex((s) => s.id === id)
  if (idx === -1) return { backend: 'memory', store: undefined }
  list[idx] = { ...list[idx], ...p }
  return { backend: 'memory', store: list[idx] }
}

/** Desactivación lógica (soft delete) — nunca borra datos. */
export async function deactivateStore(id: string): Promise<{ backend: RepoBackend; ok: boolean }> {
  const res = await updateStore(id, { active: false })
  return { backend: res.backend, ok: Boolean(res.store) }
}
