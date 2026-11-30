// /api/push/subscribe — POST (guardar suscripción) · DELETE (eliminar)
// Requiere sesión Supabase: el cliente envía su access token como Bearer.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { sanitizeText, isSafeHttpUrl } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function getUserId(request: NextRequest): Promise<string | null> {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!token || !url || !anon) return null
  const sb = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await sb.auth.getUser(token)
  return error || !data.user ? null : data.user.id
}

export async function POST(request: NextRequest) {
  const rl = rateLimit(`push-sub:${clientIp(request.headers)}`, 30, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  const userId = await getUserId(request)
  if (!userId) return NextResponse.json({ ok: false, error: 'Inicia sesión para recibir alertas push.' }, { status: 401 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const b = body as Record<string, unknown>
  const endpoint = sanitizeText(b?.endpoint, 500)
  const p256dh = sanitizeText(b?.p256dh, 200)
  const auth = sanitizeText(b?.auth, 100)
  if (!isSafeHttpUrl(endpoint) || !endpoint.startsWith('https://')) return NextResponse.json({ ok: false, error: 'Endpoint inválido.' }, { status: 422 })
  if (!p256dh || !auth) return NextResponse.json({ ok: false, error: 'Claves de suscripción inválidas.' }, { status: 422 })

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: false, error: 'Supabase no está configurado.' }, { status: 503 })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await sb.from('push_subscriptions').upsert({ user_id: userId, endpoint, p256dh, auth }, { onConflict: 'endpoint' })
  if (error) {
    console.error('Error guardando suscripción push:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo guardar la suscripción.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true }, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const userId = await getUserId(request)
  if (!userId) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const endpoint = sanitizeText((body as Record<string, unknown>)?.endpoint, 500)
  if (!endpoint) return NextResponse.json({ ok: false, error: 'Endpoint requerido.' }, { status: 400 })

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: false, error: 'Supabase no está configurado.' }, { status: 503 })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await sb.from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', userId)
  if (error) return NextResponse.json({ ok: false, error: 'No se pudo eliminar la suscripción.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
