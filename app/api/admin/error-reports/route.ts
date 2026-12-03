// /api/admin/error-reports — GET ?status=&format=json|md · PATCH { id, status?, admin_note? }
// Bandeja de Reportes de Fallas — SOLO Super-Admin (cookie de sesión admin).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { serviceClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const authed = (req: NextRequest) => verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value).ok

interface ReportRow {
  id: string; created_at: string; role: string; name: string; identifier: string
  link: string; path: string; device: string; message: string
  status: 'nuevo' | 'revisado' | 'resuelto'; admin_note: string
}

export async function GET(request: NextRequest) {
  if (!authed(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Backend no configurado.' }, { status: 503 })

  const url = request.nextUrl
  const status = url.searchParams.get('status')
  const format = url.searchParams.get('format') === 'md' ? 'md' : 'json'

  let query = sb.from('error_reports').select('*').order('created_at', { ascending: false }).limit(500)
  if (status && ['nuevo', 'revisado', 'resuelto'].includes(status)) query = query.eq('status', status)
  const { data, error } = await query
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  const reports = (data ?? []) as ReportRow[]

  if (format === 'md') return new NextResponse(buildMarkdown(reports), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="reportes-fallas-${new Date().toISOString().slice(0, 10)}.md"`,
    },
  })
  const counts = { nuevo: 0, revisado: 0, resuelto: 0 } as Record<string, number>
  for (const r of reports) counts[r.status] = (counts[r.status] ?? 0) + 1
  return NextResponse.json({ ok: true, reports, counts })
}

export async function PATCH(request: NextRequest) {
  if (!authed(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Backend no configurado.' }, { status: 503 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Solicitud inválida.' }, { status: 400 }) }
  const b = body as Record<string, unknown>
  const id = String(b.id ?? '')
  const status = b.status != null ? String(b.status) : undefined
  const adminNote = b.admin_note != null ? String(b.admin_note).trim().slice(0, 500) : undefined
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: 'ID no válido.' }, { status: 422 })
  if (status !== undefined && !['nuevo', 'revisado', 'resuelto'].includes(status)) return NextResponse.json({ ok: false, error: 'Estado no válido.' }, { status: 422 })

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (status !== undefined) patch.status = status
  if (adminNote !== undefined) patch.admin_note = adminNote
  const { error } = await sb.from('error_reports').update(patch).eq('id', id)
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

// ── Documento consolidado para análisis IA ─────────────────────────
function buildMarkdown(reports: ReportRow[]): string {
  const generated = new Date().toISOString()
  const counts = { nuevo: 0, revisado: 0, resuelto: 0 } as Record<string, number>
  for (const r of reports) counts[r.status] = (counts[r.status] ?? 0) + 1
  const lines: string[] = [
    '# Documento para Análisis IA — Reportes de Fallas · Nexo Tiendas',
    '',
    `Generado: ${generated} · Total de reportes: ${reports.length} · nuevo: ${counts.nuevo} · revisado: ${counts.revisado} · resuelto: ${counts.resuelto}`,
    '',
    '> **Instrucciones para la IA que analice este documento**',
    '>',
    '> Eres un revisor/arquitecto asistente. Tu trabajo es:',
    '> 1. Agrupar los reportes por tema/causa raíz (red, base de datos, UI, pagos, Mini Tienditas, etc.).',
    '> 2. Detectar patrones repetidos y señalar las causas más probables con evidencia.',
    '> 3. Proponer mejoras concretas y priorizadas (qué cambiar, dónde y por qué).',
    '> 4. Señalar riesgos de seguridad o de datos si los detectas.',
    '>',
    '> **IMPORTANTE: NO modifiques, edites, borres ni despliegues código por cuenta propia.**',
    '> Este documento es SOLO para análisis y recomendaciones. Cualquier cambio lo aplica el equipo humano tras revisar.',
    '',
    '---',
    '',
  ]
  reports.forEach((r, i) => {
    lines.push(
      `## Reporte ${i + 1} — ${String(r.status).toUpperCase()} — ${r.created_at}`,
      '',
      `- **Rol:** ${r.role}`,
      `- **Nombre:** ${r.name || '—'}`,
      `- **Identificador:** ${r.identifier || '—'}`,
      `- **Enlace al perfil/origen:** ${r.link || '—'}`,
      `- **Ruta:** ${r.path || '—'}`,
      `- **Dispositivo:** ${r.device || '—'}`,
      `- **Nota del admin:** ${r.admin_note || '—'}`,
      '',
      '**Mensaje del usuario:**',
      '',
      '```',
      r.message.replace(/```/g, '\\`\\`\\`'),
      '```',
      '',
      '---',
      '',
    )
  })
  return lines.join('\n')
}
