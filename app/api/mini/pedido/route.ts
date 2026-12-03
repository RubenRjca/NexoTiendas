// /api/mini/pedido — POST { slug, code, items: [{ productId, qty }], note?, commitment? }
// Pedido enviado desde la paginita pública (sin cuenta, rate limited).
// Los TOTALES se calculan en el servidor con los precios del catálogo:
// nunca se confía en montos del cliente. Si TODO está disponible nace como
// 'por_confirmar'; si incluye agotados nace como 'en_espera_stock' y exige
// commitment: true (el cliente aceptó el compromiso de recibirlo en la
// próxima reposición; no es revocable a última hora una vez en ruta).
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

const round2 = (n: number) => Math.round(n * 100) / 100

export async function POST(request: NextRequest) {
  const rl = rateLimit(`mini-pedido:${clientIp(request.headers)}`, 20, 600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiados pedidos seguidos. Intenta de nuevo en unos minutos.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Solicitud inválida.' }, { status: 400 }) }
  const b = body as Record<string, unknown>
  const slug = String(b.slug ?? '').trim().toLowerCase()
  const code = String(b.code ?? '').trim().toUpperCase()
  const note = String(b.note ?? '').trim().slice(0, 200)
  const commitment = b.commitment === true
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 40) : []
  if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(slug)) return NextResponse.json({ ok: false, error: 'Tienda no válida.' }, { status: 422 })
  if (!/^[A-Z0-9]{4,10}$/.test(code)) return NextResponse.json({ ok: false, error: 'Código de cliente no válido.' }, { status: 422 })

  const clean = rawItems
    .map((i) => ({ productId: String((i as Record<string, unknown>)?.productId ?? ''), qty: Math.floor(Number((i as Record<string, unknown>)?.qty)) }))
    .filter((i) => /^[0-9a-f-]{36}$/i.test(i.productId) && Number.isFinite(i.qty) && i.qty > 0 && i.qty <= 99)
  if (clean.length === 0) return NextResponse.json({ ok: false, error: 'Agrega al menos un producto al pedido.' }, { status: 422 })

  const client = sb()
  if (!client) return NextResponse.json({ ok: false, error: 'Servicio no disponible por ahora.' }, { status: 503 })

  const { data: store } = await client.from('mini_stores').select('id, name, status').eq('slug', slug).maybeSingle()
  if (!store) return NextResponse.json({ ok: false, error: 'Esta Mini Tiendita no existe.' }, { status: 404 })
  if (String(store.status) === 'paused') return NextResponse.json({ ok: false, error: 'Esta Mini Tiendita está pausada por ahora. Escríbele a tu vendedor directamente.' }, { status: 409 })

  const { data: cli } = await client.from('mini_clients').select('id, name').eq('code', code).eq('store_id', store.id).maybeSingle()
  if (!cli) return NextResponse.json({ ok: false, error: 'Código no encontrado en esta tienda. Revisa con tu vendedor.' }, { status: 404 })

  const ids = [...new Set(clean.map((i) => i.productId))]
  const { data: products } = await client.from('mini_products').select('id, name, price_usd, unit, stock_qty').in('id', ids).eq('store_id', store.id).eq('active', true)
  const priceMap = new Map((products ?? []).map((p) => [String(p.id), { name: String(p.name), price: Number(p.price_usd), stock: p.stock_qty == null ? null : Number(p.stock_qty) }]))

  const agotados = clean.filter((i) => priceMap.get(i.productId)?.stock === 0).map((i) => priceMap.get(i.productId)?.name)
  const encargo = agotados.length > 0
  if (encargo && !commitment) {
    return NextResponse.json({ ok: false, needsCommitment: true, error: `Agotado: ${[...new Set(agotados)].join(', ')}. Puedes encargarlo para la próxima reposición aceptando el compromiso de recibirlo.` }, { status: 409 })
  }

  const items = clean
    .map((i) => { const p = priceMap.get(i.productId); return p ? { name: p.name, qty: i.qty, unitPrice: p.price, amount: round2(i.qty * p.price), product_id: i.productId } : null })
    .filter((x): x is { name: string; qty: number; unitPrice: number; amount: number; product_id: string } => x !== null)
  if (items.length === 0) return NextResponse.json({ ok: false, error: 'Los productos ya no están disponibles. Actualiza el catálogo.' }, { status: 422 })

  const total = round2(items.reduce((s, i) => s + i.amount, 0))
  const bcv = await getBcvRate()
  if (bcv.rate == null) return NextResponse.json({ ok: false, error: 'Tasa BCV no disponible en este momento. Intenta en unos minutos o pide por WhatsApp.' }, { status: 503 })

  const due = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  const summary = items.map((i) => `${i.qty}× ${i.name}`).join(', ').slice(0, 300)

  const { data: inserted, error: insErr } = await client.from('mini_orders').insert({
    store_id: store.id, client_id: cli.id,
    items, items_summary: summary,
    total_usd: total, bcv_rate: bcv.rate,
    freq: 'semanal', due_date: due,
    state: encargo ? 'en_espera_stock' : 'por_confirmar', origin: 'cliente', note,
  }).select('id').single()
  if (insErr || !inserted) {
    console.error('mini/pedido insert:', insErr?.message)
    return NextResponse.json({ ok: false, error: 'No se pudo registrar el pedido. Intenta por WhatsApp.' }, { status: 500 })
  }

  await client.from('mini_activity').insert({ store_id: store.id, client_id: cli.id, kind: encargo ? 'order' : 'order', summary: encargo ? `Encargo web de ${String(cli.name)} · $${total.toFixed(2)} · en espera de stock` : `Pedido web de ${String(cli.name)} · $${total.toFixed(2)} · por confirmar` })

  return NextResponse.json({ ok: true, state: encargo ? 'en_espera_stock' : 'por_confirmar', order_id: String(inserted.id), total_usd: total, bcv_rate: bcv.rate })
}
