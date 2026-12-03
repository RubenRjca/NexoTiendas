// ── Inventario de ruta: descuento y reposición automática ──────────
// Solo toca líneas con product_id (del catálogo). Líneas manuales
// (monto manual) no descuentan stock. Nunca bloquea la operación:
// floor en 0 y registro en auditoría si hizo falta ajustar.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { MiniOrderItem } from '@/components/mini/mini-types'

interface StockLine { product_id: string; qty: number; reserved: boolean }

const linesOf = (items: MiniOrderItem[]): StockLine[] => {
  const map = new Map<string, { qty: number; reserved: boolean }>()
  for (const i of items) {
    if (!i?.product_id) continue
    const qty = Math.floor(Number(i.qty))
    if (!Number.isFinite(qty) || qty <= 0) continue
    const prev = map.get(i.product_id) ?? { qty: 0, reserved: true }
    prev.qty += qty
    prev.reserved = prev.reserved && Boolean(i.stock_reserved) // una línea sin marcar desactiva la reserva de esa línea
    map.set(i.product_id, prev)
  }
  return [...map].map(([product_id, v]) => ({ product_id, qty: v.qty, reserved: v.reserved }))
}

/** Descuenta unidades del stock controlado (stock_qty null = no controlado → se ignora). */
export async function decrementStock(sb: SupabaseClient, storeId: string, items: MiniOrderItem[]): Promise<void> {
  const lines = linesOf(items).filter((l) => !l.reserved) // las reservadas ya descontaron al asignarse
  if (lines.length === 0) return
  const { data: rows } = await sb.from('mini_products').select('id, name, stock_qty').in('id', lines.map((l) => l.product_id)).eq('store_id', storeId)
  const current = new Map((rows ?? []).map((r) => [String(r.id), { name: String(r.name), stock: r.stock_qty as number | null }]))
  for (const line of lines) {
    const row = current.get(line.product_id)
    if (!row || row.stock == null) continue // sin control
    const next = Math.max(0, row.stock - line.qty)
    await sb.from('mini_products').update({ stock_qty: next }).eq('id', line.product_id).eq('store_id', storeId)
    if (row.stock < line.qty) {
      await sb.from('mini_activity').insert({ store_id: storeId, kind: 'inventory', summary: `Stock insuficiente de ${row.name}: quedaba ${row.stock}, se descontaron todo; quedan 0` })
    }
  }
}

/** Repone unidades al stock controlado (anulación del último movimiento por error). */
export async function restockItems(sb: SupabaseClient, storeId: string, items: MiniOrderItem[]): Promise<boolean> {
  const lines = linesOf(items)
  if (lines.length === 0) return false
  const { data: rows } = await sb.from('mini_products').select('id, stock_qty').in('id', lines.map((l) => l.product_id)).eq('store_id', storeId)
  const current = new Map((rows ?? []).map((r) => [String(r.id), r.stock_qty as number | null]))
  let touched = false
  for (const line of lines) {
    const stock = current.get(line.product_id)
    if (stock == null) continue // sin control
    await sb.from('mini_products').update({ stock_qty: stock + line.qty }).eq('id', line.product_id).eq('store_id', storeId)
    touched = true
  }
  return touched
}


/** Repone SOLO las líneas reservadas (cancelación de un encargo ya asignado). */
export async function restockReservedItems(sb: SupabaseClient, storeId: string, items: MiniOrderItem[]): Promise<boolean> {
  const lines = linesOf(items).filter((l) => l.reserved)
  if (lines.length === 0) return false
  const { data: rows } = await sb.from('mini_products').select('id, stock_qty').in('id', lines.map((l) => l.product_id)).eq('store_id', storeId)
  const current = new Map((rows ?? []).map((r) => [String(r.id), r.stock_qty as number | null]))
  let touched = false
  for (const line of lines) {
    const stock = current.get(line.product_id)
    if (stock == null) continue
    await sb.from('mini_products').update({ stock_qty: stock + line.qty }).eq('id', line.product_id).eq('store_id', storeId)
    touched = true
  }
  return touched
}

export interface AssignedWaiting {
  orderId: string
  clientId: string
  totalUsd: number
  summary: string
}

/**
 * Al REPONER stock (carga del día / +1 unidad / fijar stock): asigna los
 * encargos 'en_espera_stock' por orden cronológico de llegada a quienes
 * alcancen con el stock disponible. Cada encargo asignado pasa a
 * 'por_confirmar' y descuenta sus unidades (sin pasarse del stock real).
 * Nunca lanza: si falla una parte, se reporta en la auditoría.
 */
export async function assignWaitingOrders(sb: SupabaseClient, storeId: string): Promise<AssignedWaiting[]> {
  const { data: waiting } = await sb
    .from('mini_orders')
    .select('id, client_id, items, total_usd, items_summary')
    .eq('store_id', storeId)
    .eq('state', 'en_espera_stock')
    .eq('voided', false)
    .order('created_at', { ascending: true })
    .limit(50)
  if (!waiting || waiting.length === 0) return []

  const ids = [...new Set(waiting.flatMap((o) => linesOf(Array.isArray(o.items) ? (o.items as MiniOrderItem[]) : []).map((l) => l.product_id)))]
  const avail = new Map<string, number | null>()
  if (ids.length > 0) {
    const { data: prods } = await sb.from('mini_products').select('id, stock_qty').in('id', ids).eq('store_id', storeId)
    for (const p of prods ?? []) avail.set(String(p.id), p.stock_qty as number | null)
  }

  const assigned: AssignedWaiting[] = []
  for (const order of waiting) {
    const items = Array.isArray(order.items) ? (order.items as MiniOrderItem[]) : []
    const lines = linesOf(items)
    const covered = lines.every((l) => {
      const cur = avail.get(l.product_id)
      return cur === undefined || cur === null || cur >= l.qty
    })
    if (!covered) continue
    // Descuenta por línea del stock controlado (persistido al instante)
    const touched: { id: string; next: number }[] = []
    for (const l of lines) {
      const cur = avail.get(l.product_id)
      if (cur == null) continue // sin control: nada que descontar
      avail.set(l.product_id, cur - l.qty)
      touched.push({ id: l.product_id, next: cur - l.qty })
    }
    for (const t of touched) await sb.from('mini_products').update({ stock_qty: t.next }).eq('id', t.id).eq('store_id', storeId)
    const reservedItems = items.map((i) => (i.product_id ? { ...i, stock_reserved: true } : i))
    const { error: updErr } = await sb.from('mini_orders').update({ state: 'por_confirmar', items: reservedItems }).eq('id', String(order.id)).eq('state', 'en_espera_stock')
    if (updErr) continue
    assigned.push({ orderId: String(order.id), clientId: String(order.client_id), totalUsd: Number(order.total_usd), summary: String(order.items_summary ?? '') })
    await sb.from('mini_activity').insert({ store_id: storeId, client_id: String(order.client_id), kind: 'inventory', summary: `Encargo confirmado por reposición ($${Number(order.total_usd).toFixed(2)}): pasa a por confirmar` })
  }
  return assigned
}
