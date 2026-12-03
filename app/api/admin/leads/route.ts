// /api/admin/leads — Solicitudes "Publicar mi tienda" pendientes de revisión (v3)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'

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
  if (!sb) return NextResponse.json({ ok: true, backend: 'memory', leads: [] })
  const { data, error } = await sb
    .from('leads')
    .select('id, business_name, business_type, state, city, phone, website, plan, message, origin_type, status, created_at')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) {
    console.error('Error listando leads:', error.message)
    return NextResponse.json({ ok: false, error: 'Error consultando solicitudes.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, backend: 'supabase', leads: data ?? [] })
}
