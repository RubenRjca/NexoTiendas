// /api/admin/announcements — GET (listar todos) · POST (publicar anuncio)
// Al publicar se notifica automáticamente a los seguidores de la tienda
// (notificación in-app + Web Push si VAPID está configurado). Rate limited.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { validateAnnouncement } from '@/lib/validation'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { notifyStoreFollowers } from '@/lib/push'
import { listStores } from '@/lib/store-repository'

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
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory', announcements: [] })
  const { data, error } = await sb
    .from('store_announcements')
    .select('id, store_slug, type, title, description, image_url, published_at, expires_at')
    .order('published_at', { ascending: false })
    .limit(200)
  if (error) {
    console.error('Error listando anuncios:', error.message)
    return NextResponse.json({ ok: false, error: 'Error consultando anuncios.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, backend: 'supabase', announcements: data ?? [] })
}

export async function POST(request: NextRequest) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const rl = rateLimit(`admin-announce:${clientIp(request.headers)}`, 20, 3_600_000)
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: 'Límite de publicaciones alcanzado (20/hora). Espera un momento.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } })
  }

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const parsed = validateAnnouncement(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa los campos marcados.', fieldErrors: parsed.errors }, { status: 422 })
  }
  const v = parsed.value

  const { stores } = await listStores()
  const store = stores.find((s) => s.slug === v.storeSlug)
  if (!store) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })
  if (!store.active) return NextResponse.json({ ok: false, error: 'La tienda está inactiva. Actívala para publicar anuncios.' }, { status: 422 })

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Supabase no está configurado: no se puede publicar.' }, { status: 503 })

  const { data: inserted, error } = await sb
    .from('store_announcements')
    .insert({
      store_slug: v.storeSlug, type: v.type, title: v.title,
      description: v.description, image_url: v.imageUrl, expires_at: v.expiresAt,
    })
    .select('id, published_at')
    .single()
  if (error) {
    console.error('Error creando anuncio:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo publicar el anuncio.' }, { status: 500 })
  }

  // Notificar seguidores de la tienda (in-app + push opcional)
  const kindLabel = v.type === 'prize' ? 'Sorteo/premio' : 'Promoción'
  const result = await notifyStoreFollowers({
    storeSlug: v.storeSlug,
    storeName: store.name,
    kind: v.type,
    title: `${kindLabel} · ${store.name}`,
    body: v.title,
    link: `/ofertas`,
  })

  return NextResponse.json({ ok: true, announcement: inserted, notified: result.notified, pushed: result.pushed }, { status: 201 })
}
