// /api/coupons/redeem — Marca el cupón como canjeado en el comercio
// El usuario muestra el código al comercio; el comercio confirma con el botón
// "Canjear con el comercio". Idempotente y con rate-limit.
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/lib/supabase-admin'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { validateCouponRedeem } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  const rl = rateLimit(`coupon-redeem:${ip}`, 20, 60 * 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: 'Demasiados intentos. Espera y prueba de nuevo.' }, { status: 429 })
  }

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const parsed = validateCouponRedeem(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Código inválido.' }, { status: 422 })
  }

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'El sistema de canje no está disponible ahora.' }, { status: 503 })

  // Leer el canje
  const { data: redemption, error: readErr } = await sb
    .from('coupon_redemptions')
    .select('id, coupon_id, status, created_at')
    .eq('code', parsed.value.code)
    .maybeSingle()
  if (readErr || !redemption) {
    return NextResponse.json({ ok: false, error: 'Código no encontrado. Revísalo e intenta de nuevo.' }, { status: 404 })
  }
  if (redemption.status === 'redeemed') {
    return NextResponse.json({ ok: false, error: 'Este cupón ya fue canjeado.', alreadyRedeemed: true }, { status: 409 })
  }

  // Comprobar vigencia del cupón
  const { data: coupon } = await sb
    .from('store_coupons')
    .select('id, expires_at, title')
    .eq('id', redemption.coupon_id)
    .maybeSingle()
  if (!coupon) return NextResponse.json({ ok: false, error: 'Cupón asociado no encontrado.' }, { status: 404 })
  if (Date.parse(String(coupon.expires_at)) <= Date.now()) {
    await sb.from('coupon_redemptions').update({ status: 'expired' }).eq('id', redemption.id).eq('status', 'claimed')
    return NextResponse.json({ ok: false, error: 'Este cupón ya venció y no puede canjearse.' }, { status: 410 })
  }

  const { error: updErr } = await sb
    .from('coupon_redemptions')
    .update({ status: 'redeemed', redeemed_at: new Date().toISOString() })
    .eq('id', redemption.id)
    .eq('status', 'claimed')
  if (updErr) {
    console.error('Error canjeando cupón:', updErr.message)
    return NextResponse.json({ ok: false, error: 'No se pudo canjear. Intenta de nuevo.' }, { status: 500 })
  }
  const { error: rpcErr } = await sb.rpc('increment_coupon_redeemed', { p_coupon_id: redemption.coupon_id })
  if (rpcErr) console.error('No se pudo incrementar redeemed_count:', rpcErr.message)
  return NextResponse.json({ ok: true, title: coupon?.title ?? null })
}
