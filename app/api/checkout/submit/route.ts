// /api/checkout/submit — Registro de pago manual (USDT / Airtm / Uglycash / Pago Móvil…)
// Crea payment_submissions en pending_review; un admin lo aprueba en /admin y
// se activa/actualiza el plan. NUNCA expone datos de cuentas: solo registra la referencia.
import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/lib/supabase-admin'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { validatePaymentSubmission } from '@/lib/validation'
import { PLANS } from '@/lib/constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const rl = rateLimit(`checkout-submit:${clientIp(request.headers)}`, 5, 60 * 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiados envíos. Espera y prueba de nuevo.' }, { status: 429 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 }) }
  const parsed = validatePaymentSubmission(body as Record<string, unknown>)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa los datos del pago.', fieldErrors: parsed.errors }, { status: 422 })
  }
  const v = parsed.value

  // Anti-fraude mínimo: el monto debe corresponder al plan (o ser >=)
  const expected = PLANS[v.plan].monthlyUsd
  if (v.amountUsd < expected) {
    return NextResponse.json({ ok: false, error: `El monto mínimo para el plan ${v.plan} es ${expected} USD.` }, { status: 422 })
  }

  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: true, persisted: false, message: 'Recibimos tu reporte. Te contactaremos para validarlo.' })

  if (v.storeSlug) {
    // Si indica slug, debe existir (evita referencias huérfanas); si no existe se guarda como negocio nuevo
    const { data: store } = await sb.from('stores').select('slug').eq('slug', v.storeSlug).maybeSingle()
    if (!store) {
      return NextResponse.json({ ok: false, error: 'No encontramos tu tienda en Nexo. Indica el nombre del negocio.' }, { status: 422 })
    }
  }

  const { error } = await sb.from('payment_submissions').insert({
    store_slug: v.storeSlug,
    business_name: v.businessName,
    plan: v.plan,
    amount_usd: v.amountUsd,
    method: v.method,
    reference: v.reference,
    payer_contact: v.payerContact,
    note: v.note,
    status: 'pending_review',
  })
  if (error) {
    console.error('Error registrando pago:', error.message)
    return NextResponse.json({ ok: false, error: 'No se pudo registrar. Intenta de nuevo.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, persisted: true, message: 'Comprobante registrado. Validaremos tu pago y activaremos el plan en un máximo de 24 horas hábiles.' })
}
