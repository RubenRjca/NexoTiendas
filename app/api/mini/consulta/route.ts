// /api/mini/consulta — POST { code }
// Consulta pública de cuenta de un cliente de Mini Tiendita por su código.
// NO requiere cuenta. Rate limited. Expone SOLO un resumen seguro:
// nunca teléfono, GPS ni referencia de dirección.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { getBcvRate } from '@/lib/bcv'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function sb() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

const usd = (n: number) => Math.round(n * 100) / 100

export async function POST(request: NextRequest) {
  const rl = rateLimit(`mini-consulta:${clientIp(request.headers)}`, 30, 600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas consultas. Intenta de nuevo en unos minutos.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Solicitud inválida.' }, { status: 400 }) }
  const raw = String((body as Record<string, unknown>)?.code ?? '').trim().toUpperCase()
  if (!/^[A-Z0-9]{4,10}$/.test(raw)) {
    return NextResponse.json({ ok: false, error: 'El código debe tener 4 a 10 caracteres (letras y números).' }, { status: 422 })
  }

  const client = sb()
  if (!client) return NextResponse.json({ ok: false, error: 'Servicio no disponible por ahora.' }, { status: 503 })

  const { data: c, error: cErr } = await client
    .from('mini_clients')
    .select('id, store_id, name, alias, code, next_due')
    .eq('code', raw)
    .maybeSingle()
  if (cErr) return NextResponse.json({ ok: false, error: 'Error consultando.' }, { status: 500 })
  if (!c) return NextResponse.json({ ok: false, error: 'Código no encontrado. Revisa con tu vendedor.' }, { status: 404 })

  const { data: store } = await client
    .from('mini_stores')
    .select('name, slug, status, route_days, zones')
    .eq('id', c.store_id)
    .maybeSingle()

  const [{ data: orders }, { data: payments }] = await Promise.all([
    client.from('mini_orders')
      .select('id, items, items_summary, total_usd, bcv_rate, due_date, state, note, created_at')
      .eq('client_id', c.id).eq('voided', false)
      .order('created_at', { ascending: false }).limit(50),
    client.from('mini_payments')
      .select('id, amount_usd, bcv_rate, kind, note, created_at')
      .eq('client_id', c.id).eq('voided', false)
      .order('created_at', { ascending: false }).limit(50),
  ])

  const deliveredOrders = (orders ?? []).filter((o) => String(o.state ?? 'entregado') === 'entregado')
  const pendingOrders = (orders ?? [])
    .filter((o) => ['por_confirmar', 'pendiente_entrega', 'en_espera_stock'].includes(String(o.state)))
    .slice(0, 10)
    .map((o) => ({ id: String(o.id), state: String(o.state), items_summary: String(o.items_summary ?? ''), total_usd: Number(o.total_usd), note: String(o.note ?? ''), created_at: String(o.created_at), due_date: String(o.due_date) }))

  const totalVentas = deliveredOrders.reduce((s, o) => s + Number(o.total_usd), 0)
  const totalPagos = (payments ?? []).reduce((s, p) => s + Number(p.amount_usd), 0)
  const saldo = usd(totalVentas - totalPagos)
  const estado = saldo <= 0.009 ? 'al_dia' : totalPagos > 0 ? 'abonado' : 'pendiente'
  const bcv = await getBcvRate()

  // Historial cronológico unificado (compras y pagos)
  const timeline = [
    ...deliveredOrders.map((o) => ({
      type: 'compra' as const,
      at: String(o.created_at),
      label: String(o.items_summary || 'Entrega'),
      amount_usd: Number(o.total_usd),
      bcv_rate: Number(o.bcv_rate),
      due_date: String(o.due_date),
    })),
    ...(payments ?? []).map((p) => ({
      type: 'pago' as const,
      at: String(p.created_at),
      label: p.kind === 'completo' ? 'Pago completo' : `Abono${p.note ? ` · ${String(p.note)}` : ''}`,
      amount_usd: Number(p.amount_usd),
      bcv_rate: Number(p.bcv_rate),
      due_date: null as string | null,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 30)

  const lastOrder = deliveredOrders[0] ?? null

  return NextResponse.json({
    ok: true,
    business: { name: store?.name ?? 'Mini Tiendita', slug: store?.slug ?? '', status: store?.status ?? 'active', zones: store?.zones ?? '', routeDays: store?.route_days ?? '' },
    client: { name: c.name, alias: c.alias, code: c.code },
    account: {
      estado,
      total_compras_usd: usd(totalVentas),
      total_abonos_usd: usd(totalPagos),
      saldo_usd: saldo,
      saldo_bs: bcv.rate != null ? usd(saldo * bcv.rate) : null,
      bcv_rate: bcv.rate,
      bcv_official_date: bcv.officialDate,
      bcv_stale: bcv.stale,
      next_due: c.next_due ?? null,
    },
    pending_orders: pendingOrders,
    last_order: lastOrder ? {
      at: String(lastOrder.created_at),
      items: String(lastOrder.items_summary ?? ''),
      total_usd: Number(lastOrder.total_usd),
      bcv_rate: Number(lastOrder.bcv_rate),
    } : null,
    timeline,
  })
}
