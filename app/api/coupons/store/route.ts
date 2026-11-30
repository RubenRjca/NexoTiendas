// /api/coupons/store?slug=tienda — Cupones vigentes de una tienda (ficha)
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/lib/supabase-admin'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const rl = rateLimit(`coupons-store:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas consultas.' }, { status: 429 })

  const slug = sanitizeText(request.nextUrl.searchParams.get('slug') ?? '', 80)
  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)) {
    return NextResponse.json({ ok: false, error: 'Tienda inválida.' }, { status: 400 })
  }

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, coupons: [] })

  const now = new Date().toISOString()
  const { data, error } = await sb
    .from('store_coupons')
    .select('id, store_slug, type, title, conditions, percent, stock_mode, stock_total, claimed_count, redeemed_count, expires_at')
    .eq('store_slug', slug)
    .eq('active', true)
    .gt('expires_at', now)
    .order('expires_at', { ascending: true })
    .limit(10)
  if (error) {
    console.error('Error listando cupones de tienda:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudieron cargar los cupones.' }, { status: 500 })
  }
  const coupons = (data ?? [])
    .filter((r) => r.stock_mode !== 'limited' || Number(r.claimed_count) < Number(r.stock_total ?? 0))
    .map((r) => ({
      id: String(r.id),
      storeSlug: String(r.store_slug),
      type: r.type,
      title: String(r.title),
      conditions: (r.conditions as string | null) ?? null,
      percent: (r.percent as number | null) ?? null,
      stockMode: r.stock_mode,
      stockTotal: (r.stock_total as number | null) ?? null,
      claimedCount: Number(r.claimed_count ?? 0),
      redeemedCount: Number(r.redeemed_count ?? 0),
      expiresAt: String(r.expires_at),
    }))
  return NextResponse.json({ ok: true, coupons })
}
