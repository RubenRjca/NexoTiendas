// /api/admin/stores/[id]/photos — GET · POST · DELETE (fotos destacadas)
// Límite estricto por plan en el servidor (Básico 2 · Destacado 5 · VIP 12);
// la base de datos lo respalda con un trigger. Rate limited.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { listStores } from '@/lib/store-repository'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { isSafeHttpUrl, sanitizeText } from '@/lib/validation'
import { PLAN_PHOTO_LIMIT } from '@/lib/constants'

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

async function findStore(id: string) {
  const { stores } = await listStores()
  return stores.find((s) => s.id === id)
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const sb = serviceClient()
  const store = await findStore(sanitizeText(params.id, 80))
  if (!store) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory', photos: store.photos ?? [], limit: PLAN_PHOTO_LIMIT[store.plan] })
  const { data, error } = await sb.from('store_photos').select('id, url, alt, sort_order').eq('store_id', store.id).order('sort_order').order('created_at')
  if (error) return NextResponse.json({ ok: false, error: 'Error consultando fotos.' }, { status: 500 })
  return NextResponse.json({ ok: true, backend: 'supabase', photos: data ?? [], limit: PLAN_PHOTO_LIMIT[store.plan] })
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const rl = rateLimit(`admin-photo:${clientIp(request.headers)}`, 60, 3_600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  const store = await findStore(sanitizeText(params.id, 80))
  if (!store) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const url = sanitizeText((body as Record<string, unknown>)?.url, 500)
  const alt = sanitizeText((body as Record<string, unknown>)?.alt ?? '', 160)
  const limit = PLAN_PHOTO_LIMIT[store.plan]

  // http(s) externa o ruta propia del sitio (/gallery/…)
  const isLocal = /^\/[A-Za-z0-9_./-]*$/.test(url)
  if (!isLocal && !isSafeHttpUrl(url)) {
    return NextResponse.json({ ok: false, error: 'URL inválida. Usa http(s) de imagen o una ruta propia (/gallery/…).' }, { status: 422 })
  }

  const sb = serviceClient()
  if (!sb) {
    return NextResponse.json({ ok: false, error: 'Supabase no está configurado: las fotos no persisten en memoria.' }, { status: 503 })
  }

  const { count } = await sb.from('store_photos').select('id', { count: 'exact', head: true }).eq('store_id', store.id)
  if ((count ?? 0) >= limit) {
    return NextResponse.json({ ok: false, error: `Límite del plan ${store.plan}: ${limit} fotos. Elimina una para añadir otra.`, limit }, { status: 409 })
  }
  const { data, error } = await sb
    .from('store_photos')
    .insert({ store_id: store.id, url, alt, sort_order: (count ?? 0) + 1 })
    .select('id, url, alt, sort_order')
    .single()
  if (error) {
    // Trigger de BD como respaldo del límite
    const msg = /Límite de fotos/.test(error.message) ? error.message : 'No se pudo añadir la foto.'
    return NextResponse.json({ ok: false, error: msg }, { status: 409 })
  }
  return NextResponse.json({ ok: true, photo: data, limit }, { status: 201 })
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const store = await findStore(sanitizeText(params.id, 80))
  if (!store) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const photoId = sanitizeText((body as Record<string, unknown>)?.photoId, 80)
  if (!/^[0-9a-f-]{36}$/i.test(photoId)) return NextResponse.json({ ok: false, error: 'Identificador de foto inválido.' }, { status: 400 })

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Supabase no está configurado.' }, { status: 503 })
  const { error } = await sb.from('store_photos').delete().eq('id', photoId).eq('store_id', store.id)
  if (error) return NextResponse.json({ ok: false, error: 'No se pudo eliminar la foto.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
