// /api/report-fraud — Reporte público de actividad sospechosa / fraude (v3)
// Rate-limited por IP. Inserta con service role (la tabla no tiene políticas
// públicas). La auto-suspensión a los 3 reportes distintos sin resolver la
// ejecuta un TRIGGER en Postgres (enforce_fraud_suspension), no el cliente.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import crypto from 'node:crypto'
import { validateFraudReport } from '@/lib/validation'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  const rl = rateLimit(`report-fraud:${ip}`, 5, 10 * 60_000)
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Enviaste demasiados reportes seguidos. Espera unos minutos e inténtalo de nuevo.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 })
  }
  const parsed = validateFraudReport(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa el motivo del reporte.', fieldErrors: parsed.errors }, { status: 422 })
  }
  const v = parsed.value

  // Huella del reportero: IP hasheada con sal — nunca guardamos la IP en claro
  const reporterKey = crypto.createHash('sha256').update(`nexo-fraud:v3:${ip}`).digest('hex').slice(0, 32)

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    // Sin Supabase configurado: constancia en el log del servidor (sin datos sensibles)
    console.log('[fraud-report]', JSON.stringify({ targetType: v.targetType, reason: v.reason, comment: v.comment ? v.comment.slice(0, 120) : null }))
    return NextResponse.json({ ok: true, persisted: false })
  }

  if (v.targetType === 'job' && !UUID_RE.test(v.jobId ?? '')) {
    return NextResponse.json({ ok: false, error: 'Vacante inválida o de demostración.' }, { status: 422 })
  }

  const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await sb.from('fraud_reports').insert({
    target_type: v.targetType,
    target_store_slug: v.targetType === 'store' ? v.storeSlug : null,
    target_job_id: v.targetType === 'job' ? v.jobId : null,
    reason: v.reason,
    comment: v.comment ?? null,
    reporter_key: reporterKey,
  })
  if (error) {
    // Mismo reportero ya reportó este objetivo: respuesta genérica (sin oráculo)
    if (String((error as { code?: string }).code) === '23505') {
      return NextResponse.json({ ok: true, duplicate: true })
    }
    console.error('Error guardando reporte de fraude:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo registrar el reporte. Intenta de nuevo.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
