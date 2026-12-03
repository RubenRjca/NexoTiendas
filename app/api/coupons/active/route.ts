// /api/coupons/active — Tiendas con cupón activo, vigente y con cupo
// Lectura ligera para el filtro "Con cupones activos" y los sellos de tarjeta.
// Solo expone datos no sensibles (slug, tipo y etiqueta corta).
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/lib/supabase-admin'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SHORT: Record<string, string> = { discount_percent: 'Descuento', free_product: 'Regalo', free_service: 'Cortesía' }

export async function GET(request: NextRequest) {
  const rl = rateLimit(`coupons-active:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas consultas.' }, { status: 429 })

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, items: [] })

  const now = new Date().toISOString()
  const { data, error } = await sb
    .from('store_coupons')
    .select('id, store_slug, type, percent')
    .eq('active', true)
    .gt('expires_at', now)
    .limit(200)
  if (error) {
    console.error('Error listando cupones activos:', error.message)
    return NextResponse.json({ ok: true, items: [] }) // degradación silenciosa
  }
  const items = (data ?? []).map((r) => ({
    couponId: String(r.id),
    storeSlug: String(r.store_slug),
    type: r.type,
    label: r.type === 'discount_percent' && r.percent ? `${r.percent}% OFF` : (SHORT[String(r.type)] ?? 'Cupón'),
  }))
  return NextResponse.json({ ok: true, items })
}
