// /api/admin/payments — GET lista de envíos de pago (v4)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ ok: true, payments: [] })
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const status = sanitizeText(request.nextUrl.searchParams.get('status') ?? '', 20)
  let q = sb
    .from('payment_submissions')
    .select('id, store_slug, business_name, plan, amount_usd, method, reference, payer_contact, note, status, created_at, reviewed_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (status) q = q.eq('status', status)
  const { data, error } = await q
  if (error) {
    console.error('Error listando pagos:', error.message)
    return NextResponse.json({ ok: false, error: 'Error consultando pagos.' }, { status: 500 })
  }
  return NextResponse.json({
    ok: true,
    payments: (data ?? []).map((r) => ({
      id: String(r.id), storeSlug: r.store_slug ?? null, businessName: r.business_name ?? null,
      plan: r.plan, amountUsd: Number(r.amount_usd), method: r.method, reference: r.reference,
      payerContact: r.payer_contact ?? null, note: r.note ?? null, status: r.status,
      createdAt: r.created_at, reviewedAt: r.reviewed_at ?? null,
    })),
  })
}
