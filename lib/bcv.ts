// ── Tasa oficial BCV (VES/USD) con caché diario y respaldo ──────
// 1) Si hay una tasa cacheada en bcv_rates con < 20 h, se usa (DB como caché).
// 2) Si no, se consulta DolarAPI (fuente "oficial" = BCV) y se guarda.
// 3) Si la API externa falla, se devuelve la ÚLTIMA tasa almacenada
//    junto con su fecha de actualización (modo contingencia).
// 4) POST /api/bcv (solo admin) permite fijar una tasa manual.
import { serviceClient } from '@/lib/supabase-admin'
import { unstable_noStore as noStore } from 'next/cache'

export interface BcvRate {
  rate: number | null
  source: string
  officialDate: string | null
  fetchedAt: string | null
  stale: boolean
  fallback: boolean
}

const API_URL = 'https://ve.dolarapi.com/v1/dolares/oficial'
const CACHE_MS = 20 * 3600 * 1000 // "caché diario" con margen

async function latestStored(): Promise<{ rate: number; source: string; official_date: string; fetched_at: string } | null> {
  const sb = serviceClient()
  if (!sb) return null
  const { data, error } = await sb
    .from('bcv_rates')
    .select('rate, source, official_date, fetched_at')
    .order('fetched_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error || !data) return null
  return { rate: Number(data.rate), source: String(data.source), official_date: String(data.official_date ?? ''), fetched_at: String(data.fetched_at) }
}

export async function getBcvRate(): Promise<BcvRate> {
  noStore()
  const stored = await latestStored()
  if (stored && Date.now() - Date.parse(stored.fetched_at) < CACHE_MS) {
    return { rate: stored.rate, source: stored.source, officialDate: stored.official_date || null, fetchedAt: stored.fetched_at, stale: false, fallback: false }
  }
  // Intentar refrescar desde la fuente externa (DolarAPI → tasa BCV)
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)
    const res = await fetch(API_URL, { signal: controller.signal, cache: 'no-store' })
    clearTimeout(timer)
    if (res.ok) {
      const json = (await res.json()) as { promedio?: number; fechaActualizacion?: string }
      const rate = Number(json.promedio)
      if (Number.isFinite(rate) && rate > 0) {
        const officialDate = typeof json.fechaActualizacion === 'string' ? json.fechaActualizacion.slice(0, 10) : ''
        const sb = serviceClient()
        if (sb) {
          await sb.from('bcv_rates').insert({ rate, source: 'dolarapi', official_date: officialDate })
        }
        return { rate, source: 'dolarapi', officialDate: officialDate || null, fetchedAt: new Date().toISOString(), stale: false, fallback: false }
      }
    }
  } catch (err) {
    console.warn('BCV: no se pudo refrescar la tasa, usando último valor almacenado.', err)
  }
  // Contingencia: última tasa almacenada
  if (stored) {
    return { rate: stored.rate, source: stored.source, officialDate: stored.official_date || null, fetchedAt: stored.fetched_at, stale: true, fallback: false }
  }
  return { rate: null, source: 'none', officialDate: null, fetchedAt: null, stale: false, fallback: true }
}

export function bsFromUsd(usd: number, rate: number | null): string {
  if (rate == null || !Number.isFinite(rate)) return 'Bs. —'
  return `Bs. ${(usd * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
