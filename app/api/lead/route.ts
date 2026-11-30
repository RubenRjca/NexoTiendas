// POST /api/lead — solicitudes "Publicar mi tienda" (formulario público)
// Validado, saneado y con rate limiting. Si Supabase está configurado,
// guarda en la tabla `leads` (solo el servidor la escribe). Si no, registra
// en el log del servidor — nunca expone detalles internos al cliente.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateLead } from '@/lib/validation'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  const rl = rateLimit(`lead:${ip}`, 5, 60_000)
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Enviaste muchas solicitudes seguidas. Espera un minuto e inténtalo de nuevo.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 })
  }

  const parsed = validateLead(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa los campos marcados.', fieldErrors: parsed.errors }, { status: 422 })
  }
  const lead = parsed.value

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (url && serviceKey) {
    try {
      const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
      const { error } = await sb.from('leads').insert({
        business_name: lead.businessName,
        business_type: lead.businessType,
        state: lead.state,
        city: lead.city,
        phone: lead.phone,
        website: lead.website ?? null,
        plan: lead.plan,
        message: lead.message ?? null,
        origin_type: lead.originType,
      })
      if (error) throw new Error(error.message)
    } catch (err) {
      console.error('Error guardando lead en Supabase:', err)
      return NextResponse.json({ ok: false, error: 'No pudimos registrar tu solicitud. Intenta de nuevo en un momento.' }, { status: 500 })
    }
  } else {
    // Sin Supabase configurado: dejar constancia en el log del servidor
    console.log('[lead:publicar]', JSON.stringify({ businessName: lead.businessName, plan: lead.plan, city: lead.city, state: lead.state }))
  }

  return NextResponse.json({ ok: true })
}
