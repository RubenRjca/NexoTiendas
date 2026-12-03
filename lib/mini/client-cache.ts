// ── Caché local de la cuenta del cliente en la paginita ───────────
// ÚNICA vez que la paginita pública usa localStorage (autorizado por
// el cliente): recordar código + último resumen para ver "Mi Cuenta /
// Mis Pendientes" sin conexión o tras cerrar el navegador.
'use client'

export interface CachedAccountSummary {
  estado: string
  saldo_usd: number
  total_compras_usd: number
  total_abonos_usd: number
  next_due: string | null
  bcv_rate: number | null
}

export interface CachedAccount {
  v: 1
  slug: string
  code: string
  client_name: string
  client_alias: string
  saved_at: string
  summary: CachedAccountSummary
}

const key = (slug: string) => `mini:account:${slug}`

export function loadAccountCache(slug: string): CachedAccount | null {
  try {
    const raw = window.localStorage.getItem(key(slug))
    if (!raw) return null
    const d = JSON.parse(raw) as CachedAccount
    if (!d || d.v !== 1 || typeof d.code !== 'string' || typeof d.summary?.saldo_usd !== 'number') return null
    return d
  } catch { return null }
}

export function saveAccountCache(entry: Omit<CachedAccount, 'v'>): void {
  try { window.localStorage.setItem(key(entry.slug), JSON.stringify({ v: 1, ...entry })) } catch { /* storage lleno/bloqueado */ }
}

export function clearAccountCache(slug: string): void {
  try { window.localStorage.removeItem(key(slug)) } catch { /* opcional */ }
}
