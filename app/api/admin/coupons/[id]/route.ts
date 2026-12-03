// /api/admin/coupons/[id] — PATCH { action: 'pause' | 'resume' } (v4)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`admin-coupon-patch:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  const id = sanitizeText(params.id, 40)
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const action = String((body as Record<string, unknown>)?.action ?? '')
  if (!['pause', 'resume'].includes(action)) return NextResponse.json({ ok: false, error: 'Acción inválida (pause|resume).' }, { status: 422 })

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: true, backend: 'memory' })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await sb.from('store_coupons').update({ active: action === 'resume' }).eq('id', id)
  if (error) {
    console.error('Error actualizando cupón:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo actualizar.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
