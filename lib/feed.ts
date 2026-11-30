'use client'
// ── Lectura pública de anuncios y vacantes (cliente) ─────────────
// Lee desde Supabase (anon key, RLS: solo vigente/activo). Si Supabase no
// está configurado o falla, devuelve los datos demo del respaldo.
import { getSupabaseBrowser, isSupabaseConfigured } from '@/lib/supabase'
import { DEMO_ANNOUNCEMENTS, DEMO_JOBS } from '@/features/feed/demo-data'
import type { StoreAnnouncement, JobPosting, Plan } from '@/types'

interface StoreMini { slug: string; name: string; verified: boolean; plan: Plan; whatsapp: string }

async function fetchStoreMinis(slugs: string[]): Promise<Map<string, StoreMini>> {
  const map = new Map<string, StoreMini>()
  if (slugs.length === 0) return map
  const sb = getSupabaseBrowser()
  if (!sb) return map
  const { data } = await sb.from('stores').select('slug, name, verified, plan, whatsapp').in('slug', slugs)
  for (const row of data ?? []) {
    map.set(String(row.slug), {
      slug: String(row.slug), name: String(row.name ?? ''), verified: Boolean(row.verified),
      plan: (row.plan as Plan) ?? 'basico', whatsapp: String(row.whatsapp ?? '').replace(/\D/g, ''),
    })
  }
  return map
}

export async function fetchAnnouncements(): Promise<{ items: StoreAnnouncement[]; source: 'live' | 'demo' }> {
  if (isSupabaseConfigured) {
    try {
      const sb = getSupabaseBrowser()!
      const now = new Date().toISOString()
      const { data, error } = await sb
        .from('store_announcements')
        .select('id, store_slug, type, title, description, image_url, published_at, expires_at')
        .gt('expires_at', now)
        .order('published_at', { ascending: false })
        .limit(60)
      if (!error && data) {
        const minis = await fetchStoreMinis([...new Set(data.map((r) => String(r.store_slug)))])
        const items: StoreAnnouncement[] = []
        for (const row of data) {
          const store = minis.get(String(row.store_slug))
          if (!store) continue // tienda inactiva o inexistente: no se muestra
          items.push({
            id: String(row.id), storeSlug: store.slug, storeName: store.name,
            storeVerified: store.verified, storePlan: store.plan,
            type: row.type === 'prize' ? 'prize' : 'promo',
            title: String(row.title), description: String(row.description ?? ''),
            imageUrl: (row.image_url as string | null) ?? null,
            publishedAt: String(row.published_at), expiresAt: String(row.expires_at),
          })
        }
        return { items, source: 'live' }
      }
    } catch (err) {
      console.warn('No se pudieron cargar anuncios en vivo; usando respaldo:', err)
    }
  }
  return { items: DEMO_ANNOUNCEMENTS, source: 'demo' }
}

export async function fetchJobs(): Promise<{ items: JobPosting[]; source: 'live' | 'demo' }> {
  if (isSupabaseConfigured) {
    try {
      const sb = getSupabaseBrowser()!
      const now = new Date().toISOString()
      const { data, error } = await sb
        .from('job_postings')
        .select('id, store_slug, title, description, jornada, category, state, city, salary, published_at, expires_at, status')
        .eq('status', 'active')
        .gt('expires_at', now)
        .order('published_at', { ascending: false })
        .limit(60)
      if (!error && data) {
        const minis = await fetchStoreMinis([...new Set(data.map((r) => String(r.store_slug)))])
        const items: JobPosting[] = []
        for (const row of data) {
          const store = minis.get(String(row.store_slug))
          if (!store) continue
          items.push({
            id: String(row.id), storeSlug: store.slug, storeName: store.name,
            storeVerified: store.verified, storeWhatsapp: store.whatsapp,
            title: String(row.title), description: String(row.description ?? ''),
            jornada: row.jornada as JobPosting['jornada'], category: String(row.category ?? 'general'),
            state: String(row.state ?? ''), city: String(row.city ?? ''),
            salary: (row.salary as string | null) ?? null,
            publishedAt: String(row.published_at), expiresAt: String(row.expires_at), status: 'active',
          })
        }
        return { items, source: 'live' }
      }
    } catch (err) {
      console.warn('No se pudieron cargar vacantes en vivo; usando respaldo:', err)
    }
  }
  return { items: DEMO_JOBS, source: 'demo' }
}

/** Tiempo restante en texto humano ("Vence en 3 días", "Vence en 5 horas"). */
export function timeLeft(expiresAt: string): string {
  const ms = Date.parse(expiresAt) - Date.now()
  if (!Number.isFinite(ms) || ms <= 0) return 'Vencida'
  const hours = Math.floor(ms / 3_600_000)
  if (hours < 1) return 'Vence en menos de 1 hora'
  if (hours < 24) return `Vence en ${hours} h`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'Vence mañana' : `Vence en ${days} días`
}

export function isRecent(publishedAt: string): boolean {
  return Date.now() - Date.parse(publishedAt) < 48 * 3_600_000
}
