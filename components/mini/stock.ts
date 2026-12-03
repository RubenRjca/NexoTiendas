// ── Inventario de ruta: descuento y reposición automática ──────────
// Solo toca líneas con product_id (del catálogo). Líneas manuales
// (monto manual) no descuentan stock. Nunca bloquea la operación:
// floor en 0 y registro en auditoría si hizo falta ajustar.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { MiniOrderItem } from '@/components/mini/mini-types'

interface StockLine { product_id: string; qty: number }

const linesOf = (items: MiniOrderItem[]): StockLine[] => {
  const map = new Map<string, number>()
  for (const i of items) {
    if (!i?.product_id) continue
    const qty = Math.floor(Number(i.qty))
    if (!Number.isFinite(qty) || qty <= 0) continue
    map.set(i.product_id, (map.get(i.product_id) ?? 0) + qty)
  }
  return [...map].map(([product_id, qty]) => ({ product_id, qty }))
}

/** Descuenta unidades del stock controlado (stock_qty null = no controlado → se ignora). */
export async function decrementStock(sb: SupabaseClient, storeId: string, items: MiniOrderItem[]): Promise<void> {
  const lines = linesOf(items)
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
