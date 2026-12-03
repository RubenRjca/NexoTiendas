// /api/bcv — GET (pública): tasa BCV vigente (con caché diario + respaldo).
//              POST (solo admin): fija una tasa manual si la fuente externa falla.
import { NextRequest, NextResponse } from 'next/server'
import { getBcvRate } from '@/lib/bcv'
import { serviceClient } from '@/lib/supabase-admin'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const data = await getBcvRate()
  return NextResponse.json({ ok: true, ...data })
}

export async function POST(request: NextRequest) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`bcv-manual:${clientIp(request.headers)}`, 10, 3_600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Límite alcanzado (10/hora).' }, { status: 429 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo inválido.' }, { status: 400 }) }
  const rate = Number((body as Record<string, unknown>)?.rate)
  if (!Number.isFinite(rate) || rate <= 0 || rate > 100_000) {
    return NextResponse.json({ ok: false, error: 'Tasa inválida (VES por USD, mayor a 0).' }, { status: 422 })
  }
  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Backend no configurado.' }, { status: 503 })
  const officialDate = new Date().toISOString().slice(0, 10)
  const { error } = await sb.from('bcv_rates').insert({ rate, source: 'manual', official_date: officialDate })
  if (error) return NextResponse.json({ ok: false, error: 'No se pudo guardar la tasa.' }, { status: 500 })
  return NextResponse.json({ ok: true, rate, source: 'manual', officialDate, fetchedAt: new Date().toISOString() })
}
