// /api/admin/leads/[id] — Aprobar / rechazar solicitud de publicación (v3)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function requireAdmin(request: NextRequest) {
  return verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok
}
function serviceClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

const ACTIONS: Record<string, string> = { approve: 'approved', reject: 'rejected', review: 'pending_review' }

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const rl = rateLimit(`admin-leads:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones. Espera un momento.' }, { status: 429 })

  const id = sanitizeText(params.id, 40)
  if (!id) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const action = String((body as Record<string, unknown>)?.action ?? '')
  const status = ACTIONS[action]
  if (!status) return NextResponse.json({ ok: false, error: 'Acción inválida (approve | reject | review).' }, { status: 422 })

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory' })
  const { data, error } = await sb.from('leads').update({ status }).eq('id', id).select('id, status').maybeSingle()
  if (error) {
    console.error('Error actualizando solicitud:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo actualizar la solicitud.' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ ok: false, error: 'Solicitud no encontrada.' }, { status: 404 })
  return NextResponse.json({ ok: true, lead: data })
}
