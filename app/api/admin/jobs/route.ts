// /api/admin/jobs — GET (listar todas) · POST (publicar vacante)
// Vigencia obligatoria: expires_at debe quedar en el futuro (máx. 30 días).
// La consulta pública filtra status='active' AND expires_at > now().
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { validateJobPosting } from '@/lib/validation'
import { clientIp, rateLimit } from '@/lib/rate-limit'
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
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory', jobs: [] })
  const { data, error } = await sb
    .from('job_postings')
    .select('id, store_slug, title, jornada, category, state, city, salary, status, published_at, expires_at')
    .order('published_at', { ascending: false })
    .limit(200)
  if (error) {
    console.error('Error listando vacantes:', error.message)
    return NextResponse.json({ ok: false, error: 'Error consultando vacantes.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, backend: 'supabase', jobs: data ?? [] })
}

export async function POST(request: NextRequest) {
  if (!requireAdmin(request)) return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  const rl = rateLimit(`admin-job:${clientIp(request.headers)}`, 20, 3_600_000)
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: 'Límite de publicaciones alcanzado (20/hora).' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } })
  }

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const parsed = validateJobPosting(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa los campos marcados.', fieldErrors: parsed.errors }, { status: 422 })
  }
  const v = parsed.value

  const { stores } = await listStores()
  const store = stores.find((s) => s.slug === v.storeSlug)
  if (!store) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })
  if (!store.active) return NextResponse.json({ ok: false, error: 'La tienda está inactiva. Actívala para publicar vacantes.' }, { status: 422 })

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Supabase no está configurado: no se puede publicar.' }, { status: 503 })

  const { data: inserted, error } = await sb
    .from('job_postings')
    .insert({
      store_slug: v.storeSlug, title: v.title, description: v.description, jornada: v.jornada,
      category: v.category, state: v.state, city: v.city, salary: v.salary, expires_at: v.expiresAt,
    })
    .select('id, expires_at')
    .single()
  if (error) {
    console.error('Error creando vacante:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo publicar la vacante.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, job: inserted }, { status: 201 })
}
