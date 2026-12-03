// /api/webhooks/nowpayments — IPN seguro de NOWPayments
// Verificación de firma HMAC-SHA512 (x-nowpayments-sig) sobre el JSON con claves
// ordenadas, comparada en tiempo constante. En pago confirmado (finished/confirmed/paid)
// activa/actualiza el plan de la tienda indicada en order_id y registra el pago.
// Si NOWPAYMENTS_IPN_SECRET no existe → 503 (nunca procesa sin verificar).
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { serviceClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const sortDeep = (obj: unknown): unknown => {
  if (Array.isArray(obj)) return obj.map(sortDeep)
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, sortDeep(v)]),
    )
  }
  return obj
}

export async function POST(request: NextRequest) {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET
  if (!secret) {
    return NextResponse.json({ ok: false, error: 'Webhook no configurado (falta NOWPAYMENTS_IPN_SECRET).' }, { status: 503 })
  }

  let raw: string
  try { raw = await request.text() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo inválido.' }, { status: 400 }) }

  let payload: Record<string, unknown>
  try { payload = JSON.parse(raw) as Record<string, unknown> } catch { return NextResponse.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }) }

  const signature = request.headers.get('x-nowpayments-sig') ?? ''
  const expected = crypto.createHmac('sha512', secret).update(JSON.stringify(sortDeep(payload))).digest('hex')

  const sigBuf = Buffer.from(signature)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return NextResponse.json({ ok: false, error: 'Firma inválida.' }, { status: 401 })
  }

  const status = String(payload.payment_status ?? '').toLowerCase()
  const orderId = String(payload.order_id ?? '').slice(0, 64)
  const paymentId = String(payload.payment_id ?? payload.id ?? '').slice(0, 64) || null
  const isPaid = ['finished', 'confirmed', 'paid'].includes(status)

  // order_id esperado: nexo:<plan>:<slug|negocio>
  const m = /^nexo:(basico|destacado|vip):([a-z0-9][a-z0-9-]{0,63}|nuevo-negocio)$/i.exec(orderId)
  const plan = m ? (m[1].toLowerCase() as 'basico' | 'destacado' | 'vip') : null
  const target = m ? m[2].toLowerCase() : null

  const sb = serviceClient()
  if (sb) {
    // Registrar el evento (idempotente por referencia)
    const reference = paymentId ? `nowpayments:${paymentId}` : `nowpayments:${orderId}:${Date.now()}`
    const { data: existing } = await sb.from('payment_submissions').select('id').eq('reference', reference.slice(0, 120)).maybeSingle()
    if (!existing) {
      await sb.from('payment_submissions').insert({
        store_slug: target && target !== 'nuevo-negocio' ? target : null,
        business_name: target === 'nuevo-negocio' || !target ? 'Negocio nuevo (NOWPayments)' : null,
        plan: plan ?? 'basico',
        amount_usd: Number(payload.price_amount ?? payload.actually_paid ?? 0) || 1,
        method: 'nowpayments',
        reference: reference.slice(0, 120),
        note: `order_id=${orderId}`,
        status: isPaid ? 'confirmed' : 'pending_review',
      }).then(() => {}, (e) => console.error('No se pudo registrar el pago IPN:', e))
    }
    if (isPaid && plan && target && target !== 'nuevo-negocio') {
      const { error } = await sb.from('stores').update({ plan }).eq('slug', target)
      if (error) console.error('No se pudo activar el plan en IPN:', error.message)
    }
  }
  return NextResponse.json({ ok: true, received: true, paid: isPaid })
}
