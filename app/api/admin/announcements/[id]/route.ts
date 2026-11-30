// /api/admin/announcements/[id] — DELETE (retirar anuncio)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`admin-announce-del:${clientIp(request.headers)}`, 30, 3_600_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas operaciones.' }, { status: 429 })

  const id = sanitizeText(params.id, 80)
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: false, error: 'Supabase no está configurado.' }, { status: 503 })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await sb.from('store_announcements').delete().eq('id', id)
  if (error) {
    console.error('Error borrando anuncio:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo borrar el anuncio.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
