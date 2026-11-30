// /api/admin/alerts — Alertas prioritarias anti-fraude para /admin (v3)
// GET: alertas sin resolver + conteos (suspendidas/en revisión). PATCH: marcar revisada.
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

export async function GET(request: NextRequest) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory', alerts: [], counts: { suspendedStores: 0, pendingStores: 0, suspendedJobs: 0, pendingLeads: 0 } })

  const [alertsQ, suspendedStoresQ, pendingStoresQ, suspendedJobsQ, pendingLeadsQ] = await Promise.all([
    sb.from('fraud_alerts').select('id, severity, title, detail, target_type, target_store_slug, target_job_id, created_at').eq('resolved', false).order('created_at', { ascending: false }).limit(20),
    sb.from('stores').select('id', { count: 'exact', head: true }).eq('status', 'suspended'),
    sb.from('stores').select('id', { count: 'exact', head: true }).eq('status', 'pending_review'),
    sb.from('job_postings').select('id', { count: 'exact', head: true }).eq('status', 'suspended'),
    sb.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'pending_review'),
  ])
  if (alertsQ.error) {
    console.error('Error listando alertas:', alertsQ.error.message)
    return NextResponse.json({ ok: false, error: 'Error consultando alertas.' }, { status: 500 })
  }
  return NextResponse.json({
    ok: true,
    backend: 'supabase',
    alerts: alertsQ.data ?? [],
    counts: {
      suspendedStores: suspendedStoresQ.count ?? 0,
      pendingStores: pendingStoresQ.count ?? 0,
      suspendedJobs: suspendedJobsQ.count ?? 0,
      pendingLeads: pendingLeadsQ.count ?? 0,
    },
  })
}

export async function PATCH(request: NextRequest) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const rl = rateLimit(`admin-alerts:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones. Espera un momento.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const id = sanitizeText((body as Record<string, unknown>)?.id, 40)
  if (!id) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory' })
  const { error } = await sb.from('fraud_alerts').update({ resolved: true }).eq('id', id)
  if (error) {
    console.error('Error resolviendo alerta:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo resolver la alerta.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
