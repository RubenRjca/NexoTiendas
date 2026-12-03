// /api/admin/payments/[id] — PATCH { action: 'approve' | 'reject' } (v4)
// Aprobar activa/actualiza el plan de la tienda indicada (si store_slug existe).
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sanitizeText, isValidPlan } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`admin-payment-patch:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  const id = sanitizeText(params.id, 40)
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const action = String((body as Record<string, unknown>)?.action ?? '')
  if (!['approve', 'reject'].includes(action)) return NextResponse.json({ ok: false, error: 'Acción inválida (approve|reject).' }, { status: 422 })

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: true, backend: 'memory' })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

  const { data: payment, error: readErr } = await sb
    .from('payment_submissions')
    .select('id, store_slug, plan, status')
    .eq('id', id)
    .maybeSingle()
  if (readErr || !payment) return NextResponse.json({ ok: false, error: 'Envío no encontrado.' }, { status: 404 })
  if (payment.status !== 'pending_review') {
    return NextResponse.json({ ok: false, error: 'Este envío ya fue procesado.' }, { status: 409 })
  }

  if (action === 'approve') {
    if (!isValidPlan(payment.plan)) return NextResponse.json({ ok: false, error: 'Plan inválido en el envío.' }, { status: 422 })
    if (payment.store_slug) {
      const { error: storeErr } = await sb.from('stores').update({ plan: payment.plan }).eq('slug', payment.store_slug)
      if (storeErr) {
        console.error('No se pudo activar el plan:', storeErr.message)
        return NextResponse.json({ ok: false, error: 'No se pudo activar el plan de la tienda.' }, { status: 500 })
      }
    }
  }
  const { error } = await sb
    .from('payment_submissions')
    .update({ status: action === 'approve' ? 'approved' : 'rejected', reviewed_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'pending_review')
  if (error) {
    console.error('Error actualizando pago:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo actualizar el envío.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
