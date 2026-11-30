// /api/admin/coupons — GET lista de cupones · POST crea cupón (v4)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { validateCoupon, sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function serviceClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}
const requireAdmin = (request: NextRequest) =>
  verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok

export async function GET(request: NextRequest) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, coupons: [] })
  const store = sanitizeText(request.nextUrl.searchParams.get('store') ?? '', 80)
  let q = sb
    .from('store_coupons')
    .select('id, store_slug, type, title, conditions, percent, stock_mode, stock_total, claimed_count, redeemed_count, active, expires_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (store) q = q.eq('store_slug', store)
  const { data, error } = await q
  if (error) {
    console.error('Error listando cupones:', error.message)
    return NextResponse.json({ ok: false, error: 'Error consultando cupones.' }, { status: 500 })
  }
  return NextResponse.json({
    ok: true,
    coupons: (data ?? []).map((r) => ({
      id: String(r.id), storeSlug: String(r.store_slug), type: r.type, title: r.title,
      conditions: r.conditions ?? null, percent: r.percent ?? null,
      stockMode: r.stock_mode, stockTotal: r.stock_total ?? null,
      claimedCount: Number(r.claimed_count ?? 0), redeemedCount: Number(r.redeemed_count ?? 0),
      active: Boolean(r.active), expiresAt: r.expires_at, createdAt: r.created_at,
    })),
  })
}

export async function POST(request: NextRequest) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const rl = rateLimit(`admin-coupon-create:${clientIp(request.headers)}`, 30, 60 * 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const parsed = validateCoupon(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa los campos del cupón.', fieldErrors: parsed.errors }, { status: 422 })
  }
  const v = parsed.value

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Supabase no está configurado.' }, { status: 503 })

  const { data: store } = await sb.from('stores').select('slug').eq('slug', v.storeSlug).maybeSingle()
  if (!store) return NextResponse.json({ ok: false, error: 'La tienda indicada no existe.' }, { status: 422 })

  const { data, error } = await sb
    .from('store_coupons')
    .insert({
      store_slug: v.storeSlug, type: v.type, title: v.title, conditions: v.conditions,
      percent: v.percent, stock_mode: v.stockMode, stock_total: v.stockTotal,
      expires_at: v.expiresAt, active: true,
    })
    .select('id')
    .single()
  if (error) {
    console.error('Error creando cupón:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo crear el cupón.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, id: data?.id ?? null }, { status: 201 })
}
