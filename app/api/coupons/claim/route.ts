// /api/coupons/claim — Emite un cupón canjeable (código único NX-XXXXXXXX)
// Cupo limitado: descuento atómico vía función claim_coupon (FOR UPDATE).
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { serviceClient } from '@/lib/supabase-admin'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { validateCouponClaim } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode = () =>
  'NX-' + Array.from(crypto.randomBytes(8), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  const rl = rateLimit(`coupon-claim:${ip}`, 10, 60 * 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: 'Demasiados intentos. Espera y prueba de nuevo.' }, { status: 429 })
  }

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const parsed = validateCouponClaim(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Cupón inválido.' }, { status: 422 })
  }

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'El sistema de cupones no está disponible ahora.' }, { status: 503 })

  // Hasta 3 intentos por colisión de código
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = makeCode()
    const { data, error } = await sb.rpc('claim_coupon', { p_coupon_id: parsed.value.couponId, p_code: code })
    if (error) {
      const msg = String(error.message ?? '')
      if (msg.includes('coupon_expired')) return NextResponse.json({ ok: false, error: 'Este cupón ya venció.' }, { status: 410 })
      if (msg.includes('coupon_depleted')) return NextResponse.json({ ok: false, error: 'Se agotaron los cupones disponibles.' }, { status: 409 })
      if (msg.includes('coupon_inactive')) return NextResponse.json({ ok: false, error: 'Este cupón ya no está disponible.' }, { status: 410 })
      if (msg.includes('coupon_not_found')) return NextResponse.json({ ok: false, error: 'Cupón no encontrado.' }, { status: 404 })
      if (msg.includes('duplicate key')) continue // código repetido: reintentar
      console.error('Error emitiendo cupón:', msg)
      return NextResponse.json({ ok: false, error: 'No se pudo emitir el cupón. Intenta de nuevo.' }, { status: 500 })
    }
    const c = data as Record<string, unknown> | null
    return NextResponse.json({
      ok: true,
      code,
      coupon: c
        ? {
            id: String(c.id), type: c.type, title: c.title, conditions: c.conditions ?? null,
            percent: (c.percent as number | null) ?? null, expiresAt: c.expires_at,
          }
        : null,
    })
  }
  return NextResponse.json({ ok: false, error: 'No se pudo emitir el cupón. Intenta de nuevo.' }, { status: 500 })
}
