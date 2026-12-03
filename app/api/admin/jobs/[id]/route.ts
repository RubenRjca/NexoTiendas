// /api/admin/jobs/[id] — PATCH { action: 'close' | 'reactivate' } → cerrar / reactivar vacante
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`admin-job-patch:${clientIp(request.headers)}`, 60, 3_600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  const id = sanitizeText(params.id, 80)
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const action = (body as Record<string, unknown>)?.action
  if (action !== 'close' && action !== 'reactivate') return NextResponse.json({ ok: false, error: 'Acción inválida (close|reactivate).' }, { status: 422 })

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: false, error: 'Supabase no está configurado.' }, { status: 503 })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const update =
    action === 'close'
      ? { status: 'closed', closed_at: new Date().toISOString() }
      : { status: 'active', closed_at: null }
  const { data, error } = await sb
    .from('job_postings')
    .update(update)
    .eq('id', id)
    .in('status', action === 'close' ? ['active'] : ['suspended', 'closed'])
    .select('id')
    .maybeSingle()
  if (error) {
    console.error('Error cerrando vacante:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo cerrar la vacante.' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ ok: false, error: 'Vacante no encontrada o no requería esa acción.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
