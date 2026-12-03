// ── Riesgo de cartera: mora + prórrogas sin abono (Mini Tienditas) ──
import type { SupabaseClient } from '@supabase/supabase-js'
import { diffDays, todayISO } from '@/lib/mini/shared'
import type { MiniOrder } from '@/components/mini/mini-types'

/** Días de mora: antigüedad del vencimiento más viejo de órdenes ENTREGADas no anuladas. */
export function clientMoraDays(orders: MiniOrder[], clientId: string): number {
  const today = todayISO()
  let oldest: string | null = null
  for (const o of orders) {
    if (o.client_id !== clientId || o.voided) continue
    if ((o.state ?? 'entregado') !== 'entregado') continue
    if (!o.due_date || o.due_date >= today) continue
    if (!oldest || o.due_date < oldest) oldest = o.due_date
  }
  return oldest ? diffDays(oldest, today) : 0
}

/** Prórrogas registradas DESPUÉS del último pago del cliente (o todas, si nunca abonó). */
export async function fetchProrrogasSinAbono(sb: SupabaseClient, storeId: string, clientId: string, lastPaymentAt: string | null): Promise<number> {
  let q = sb.from('mini_activity').select('id', { count: 'exact', head: true }).eq('store_id', storeId).eq('client_id', clientId).eq('kind', 'prorroga')
  if (lastPaymentAt) q = q.gt('created_at', lastPaymentAt)
  const { count, error } = await q
  if (error) return 0 // sin dato confiable: no bloquear por un error de lectura
  return count ?? 0
}

export const lastPaymentAtOf = (payments: { client_id: string; created_at: string; voided: boolean }[], clientId: string): string | null => {
  let latest: string | null = null
  for (const p of payments) {
    if (p.client_id !== clientId || p.voided) continue
    if (!latest || p.created_at > latest) latest = p.created_at
  }
  return latest
}
