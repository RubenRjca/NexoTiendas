// /api/checkout/nowpayments — Crea factura/orden en NOWPayments (si hay API key)
// Si NOWPAYMENTS_API_KEY no está configurada, responde con fallback 'manual'
// para que el cliente ofrezca el flujo guiado (Airtm/Uglycash/USDT/Pago Móvil).
import { NextRequest, NextResponse } from 'next/server'
import { isValidPlan, sanitizeText } from '@/lib/validation'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { PLANS } from '@/lib/constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const rl = rateLimit(`checkout-np:${clientIp(request.headers)}`, 10, 60 * 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiados intentos. Espera y prueba de nuevo.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const b = (body ?? {}) as Record<string, unknown>
  const plan = String(b.plan ?? '')
  const storeSlug = sanitizeText(b.storeSlug ?? '', 80) || null
  const businessName = sanitizeText(b.businessName ?? '', 120) || null

  if (!isValidPlan(plan)) return NextResponse.json({ ok: false, error: 'Plan inválido.' }, { status: 422 })
  if (storeSlug && !/^[a-z0-9][a-z0-9-]{1,79}$/.test(storeSlug)) return NextResponse.json({ ok: false, error: 'Slug inválido.' }, { status: 422 })
  if (!storeSlug && !businessName) return NextResponse.json({ ok: false, error: 'Indica tu negocio o el slug de tu tienda.' }, { status: 422 })

  const apiKey = process.env.NOWPAYMENTS_API_KEY
  const amountUsd = PLANS[plan].monthlyUsd

  if (!apiKey) {
    // Fallback limpio: aún no hay claves — el cliente ofrece pago manual guiado
    return NextResponse.json({ ok: false, fallback: 'manual', error: 'El cobro automático con cripto aún no está activado. Te mostramos las opciones manuales.' }, { status: 200 })
  }

  const orderId = `nexo:${plan}:${storeSlug ?? 'nuevo-negocio'}`.slice(0, 64)
  try {
    const res = await fetch('https://api.nowpayments.io/v1/invoice', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        price_amount: amountUsd,
        price_currency: 'usd',
        order_id: orderId,
        order_description: `Nexo Tiendas — Plan ${plan.toUpperCase()} (${amountUsd} USD/mes)${storeSlug ? ` · ${storeSlug}` : businessName ? ` · ${businessName}` : ''}`,
        ipn_callback_url: `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nexotiendas.vercel.app').replace(/\/$/, '')}/api/webhooks/nowpayments`,
      }),
      signal: AbortSignal.timeout(12_000),
    })
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null
    if (!res.ok || !data) {
      console.error('NOWPayments invoice error:', res.status, data)
      return NextResponse.json({ ok: false, error: 'La pasarela no respondió. Usa el flujo manual o intenta en unos minutos.' }, { status: 502 })
    }
    const invoiceUrl = String(data.invoice_url ?? data.pay_url ?? '')
    if (!/^https:\/\//.test(invoiceUrl)) {
      return NextResponse.json({ ok: false, error: 'Respuesta inesperada de la pasarela.' }, { status: 502 })
    }
    return NextResponse.json({ ok: true, invoiceUrl, orderId })
  } catch (err) {
    console.error('NOWPayments fetch error:', err)
    return NextResponse.json({ ok: false, error: 'No se pudo contactar la pasarela. Usa el flujo manual.' }, { status: 502 })
  }
}
