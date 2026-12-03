// /api/error-report — POST { role, name?, identifier?, link?, path?, device?, message }
// Reporte global de fallas (público, rate limited, INSERT controlado).
// Solo el Super-Admin puede leer/gestionar (vía /api/admin/error-reports).
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/lib/supabase-admin'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ROLES = new Set(['visitante', 'cliente', 'cliente_mini', 'vendedor', 'comercio'])

export async function POST(request: NextRequest) {
  const rl = rateLimit(`error-report:${clientIp(request.headers)}`, 5, 600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiados reportes seguidos. Intenta en unos minutos.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Solicitud inválida.' }, { status: 400 }) }
  const b = body as Record<string, unknown>
  const message = String(b.message ?? '').trim()
  if (message.length < 3 || message.length > 2000) return NextResponse.json({ ok: false, error: 'Describe la falla en 3 a 2000 caracteres.' }, { status: 422 })

  const roleRaw = String(b.role ?? 'visitante')
  const role = ROLES.has(roleRaw) ? roleRaw : 'visitante'
  const name = String(b.name ?? '').trim().slice(0, 120)
  const identifier = String(b.identifier ?? '').trim().slice(0, 200)
  const link = String(b.link ?? '').trim().slice(0, 300)
  const path = String(b.path ?? '').trim().slice(0, 300)
  const device = String(b.device ?? '').trim().slice(0, 300)

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Servicio no disponible por ahora.' }, { status: 503 })
  const { error } = await sb.from('error_reports').insert({ role, name, identifier, link, path, device, message })
  if (error) {
    console.error('error-report insert:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo guardar el reporte.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
