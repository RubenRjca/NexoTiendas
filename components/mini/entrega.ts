// ── Helpers de confirmación de pedido/entrega (Mini Tienditas) ─────
import type { SupabaseClient } from '@supabase/supabase-js'
import { fmtUsd } from '@/lib/mini/shared'

/** Confirma un pedido 'por_confirmar' → 'pendiente_entrega' (con auditoría). */
export async function confirmOrder(sb: SupabaseClient, storeId: string, orderId: string, clientName: string, totalUsd: number) {
  const { error } = await sb.from('mini_orders').update({ state: 'pendiente_entrega' }).eq('id', orderId).eq('state', 'por_confirmar')
  if (error) throw new Error(error.message)
  await sb.from('mini_activity').insert({ store_id: storeId, kind: 'order', summary: `Pedido confirmado (${fmtUsd(totalUsd)}) de ${clientName} · pendiente de entrega` })
}

/** Confirma la ENTREGA de un pedido 'pendiente_entrega' → 'entregado' (auditoría).
 *  El monto pasa a contar como fiado del cliente automáticamente. */
export async function confirmDelivery(sb: SupabaseClient, storeId: string, orderId: string, clientName: string, totalUsd: number) {
  const { error } = await sb.from('mini_orders').update({ state: 'entregado' }).eq('id', orderId).eq('state', 'pendiente_entrega')
  if (error) throw new Error(error.message)
  await sb.from('mini_activity').insert({ store_id: storeId, kind: 'order', summary: `Entrega confirmada (${fmtUsd(totalUsd)}) a ${clientName}` })
}

/** Anula un pedido pendiente (por_confirmar / pendiente_entrega / en_espera_stock) sin tocar el ledger de fiado. */
export async function cancelOrder(sb: SupabaseClient, storeId: string, orderId: string, clientName: string, reason: string) {
  const { error } = await sb.from('mini_orders').update({ state: 'cancelado', voided: true, voided_at: new Date().toISOString(), void_reason: reason.slice(0, 200) }).eq('id', orderId).in('state', ['por_confirmar', 'pendiente_entrega', 'en_espera_stock'])
  if (error) throw new Error(error.message)
  await sb.from('mini_activity').insert({ store_id: storeId, kind: 'void', summary: `Pedido cancelado de ${clientName}: ${reason.slice(0, 120)}` })
}
