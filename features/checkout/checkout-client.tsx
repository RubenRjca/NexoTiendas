'use client'
// ── v4 · Checkout de planes: USD / cripto (híbrido) ─────────────
// Dos rieles:
//   A) NOWPayments (factura/orden): si las API keys están cargadas, el webhook
//      /api/webhooks/nowpayments confirma el pago y activa el plan solo.
//   B) Pago externo/manual (USDT, Binance Pay, Airtm, Uglycash, Pago Móvil,
//      enlace de tarjeta/Google Pay/PayPal): el cliente paga fuera, registra
//      la referencia y un admin valida en /admin (≤24h hábiles).
// Nunca se piden contraseñas ni datos completos de tarjetas/tarjetas.
// Las direcciones/billeteras solo se muestran si el dueño las publica por env.
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Crown, Star, Store, ShieldCheck, Loader2, Bitcoin, Wallet, Banknote, CreditCard,
  MessageCircle, Copy, Check, ExternalLink, Lock,
} from 'lucide-react'
import { PLANS, whatsappLink, SITE_URL } from '@/lib/constants'
import { isValidPlan } from '@/lib/validation'
import { PAYMENT_METHOD_LABEL } from '@/types'
import type { Plan, PaymentMethod } from '@/types'

const PLAN_ICON: Record<Plan, typeof Store> = { basico: Store, destacado: Star, vip: Crown }
const PLAN_ORDER: Plan[] = ['basico', 'destacado', 'vip']

const AIRTM_LINK = process.env.NEXT_PUBLIC_AIRTM_LINK ?? ''
const UGLYCASH_LINK = process.env.NEXT_PUBLIC_UGLYCASH_LINK ?? ''
const CARD_LINK = process.env.NEXT_PUBLIC_CARD_LINK ?? ''
const USDT_WALLET = process.env.NEXT_PUBLIC_USDT_WALLET ?? ''
const BINANCE_PAY_ID = process.env.NEXT_PUBLIC_BINANCE_PAY_ID ?? ''
const PAGOMOVIL = process.env.NEXT_PUBLIC_PAGOMOVIL ?? '' // JSON: {"bank":"...","phone":"...","id":"V-..."}

const MANUAL_METHODS: PaymentMethod[] = ['usdt', 'binance_pay', 'airtm', 'uglycash', 'pago_movil', 'card_link', 'otro']

export function CheckoutClient({ initialPlan, initialStore }: { initialPlan?: string; initialStore?: string }) {
  const params = useSearchParams()
  const storeFromUrl = (initialStore ?? params?.get('store') ?? '').slice(0, 80)
  const planFromUrl = isValidPlan(initialPlan ?? params?.get('plan')) ? ((initialPlan ?? params?.get('plan')) as Plan) : 'destacado'

  const [plan, setPlan] = useState<Plan>(planFromUrl)
  const [tab, setTab] = useState<'crypto' | 'manual'>('crypto')
  const [storeSlug, setStoreSlug] = useState(storeFromUrl)
  const [businessName, setBusinessName] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('usdt')
  const [reference, setReference] = useState('')
  const [payerContact, setPayerContact] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => { if (isValidPlan(initialPlan)) setPlan(initialPlan as Plan) }, [initialPlan])

  const price = PLANS[plan].monthlyUsd
  const pagoMovil = useMemo(() => {
    if (!PAGOMOVIL) return null
    try { return JSON.parse(PAGOMOVIL) as { bank?: string; phone?: string; id?: string } } catch { return null }
  }, [])

  const copy = async (label: string, value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(label); window.setTimeout(() => setCopied(null), 1500) } catch { /* noop */ }
  }

  const payWithCrypto = async () => {
    if (busy) return
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/checkout/nowpayments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, storeSlug: storeSlug.trim() || undefined, businessName: businessName.trim() || undefined }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; invoiceUrl?: string; fallback?: string; error?: string } | null
      if (data?.ok && data.invoiceUrl) {
        window.location.href = data.invoiceUrl
        return
      }
      if (data?.fallback === 'manual') {
        setTab('manual')
        setError('El cobro automático con cripto aún no está activado. Usa el flujo de pago externo abajo y registra tu referencia; lo validamos manualmente.')
        return
      }
      setError(data?.error ?? 'No se pudo generar la factura cripto. Usa el pago externo.')
    } catch {
      setError('Error de conexión con la pasarela. Usa el pago externo.')
    } finally {
      setBusy(false)
    }
  }

  const submitManual = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(null); setDone(null)
    try {
      const res = await fetch('/api/checkout/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeSlug: storeSlug.trim() || null,
          businessName: businessName.trim() || null,
          plan,
          amountUsd: price,
          method,
          reference: reference.trim(),
          payerContact: payerContact.trim() || null,
          note: note.trim() || null,
        }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string; fieldErrors?: Record<string, string> } | null
      if (!res.ok || !data?.ok) {
        const firstField = data?.fieldErrors ? Object.values(data.fieldErrors)[0] : null
        setError(firstField ?? data?.error ?? 'No se pudo registrar el comprobante.')
        return
      }
      setDone(data.message ?? 'Comprobante registrado.')
      setReference(''); setNote('')
    } catch {
      setError('Error de conexión. Revisa tu red e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold">Activar mi plan</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white sm:text-4xl">Paga en dólares o cripto.<br />Tu plan se activa al confirmarse.</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-noche/70 dark:text-papel/75">
        Precios mensuales en USD (equivalente en moneda local al cambio del día).Sin permanencia. Nunca te pediremos contraseñas ni datos completos de tus tarjetas.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        {/* Paso 1 — Plan */}
        <section aria-labelledby="checkout-plan" className="lg:col-span-2">
          <h2 id="checkout-plan" className="font-display text-xs font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">1 · Elige tu plan</h2>
          <div className="mt-3 grid gap-3" role="radiogroup" aria-label="Plan a activar">
            {PLAN_ORDER.map((id) => {
              const Icon = PLAN_ICON[id]
              const active = plan === id
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPlan(id)}
                  className={`card flex items-center gap-4 p-4 text-left transition ${active ? 'border-gold ring-2 ring-gold' : 'hover:border-gold/50'}`}
                >
                  <Icon size={26} className="shrink-0 text-naranja dark:text-gold" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-sm font-extrabold text-noche dark:text-white">{PLANS[id].label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-noche/60 dark:text-papel/60">{PLANS[id].tagline}</span>
                  </span>
                  <span className="shrink-0 font-display text-2xl font-extrabold text-noche dark:text-white">${PLANS[id].monthlyUsd}<span className="text-[10px] font-bold text-noche/50 dark:text-papel/50">/mes</span></span>
                </button>
              )
            })}
          </div>

          <div className="mt-4 card border-emerald-500/30 p-4 text-[11px] leading-relaxed text-noche/70 dark:text-papel/75">
            <p className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400"><ShieldCheck size={14} aria-hidden /> Compra protegida</p>
            <p className="mt-1">Validamos cada pago. Si pagaste y no se activó en 24h hábiles, escríbenos por WhatsApp con tu referencia y lo resolvemos. Nexo nunca almacena datos de tus tarjetas ni de tus cuentas.</p>
          </div>
        </section>

        {/* Paso 2 — Método y pago */}
        <section aria-labelledby="checkout-pay" className="lg:col-span-3">
          <h2 id="checkout-pay" className="font-display text-xs font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">2 · ¿Cómo pagas?</h2>

          {/* Negocio a activar */}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor="co-slug" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">Slug de tu tienda (si ya está en la red)</label>
              <input id="co-slug" value={storeSlug} onChange={(e) => setStoreSlug(e.target.value)} placeholder="viste-bien" className="input-base" inputMode="url" autoComplete="off" />
            </div>
            <div>
              <label htmlFor="co-negocio" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">…o nombre del negocio (si eres nuevo)</label>
              <input id="co-negocio" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Arepera Doña Carmen" className="input-base" maxLength={120} />
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-4 inline-flex rounded-2xl border border-noche/10 p-1 dark:border-white/10" role="tablist" aria-label="Método de pago">
            <button type="button" role="tab" aria-selected={tab === 'crypto'} onClick={() => setTab('crypto')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide transition ${tab === 'crypto' ? 'bg-noche text-gold dark:bg-gold dark:text-noche' : 'text-noche/60 hover:text-noche dark:text-papel/60 dark:hover:text-papel'}`}>
              <Bitcoin size={14} aria-hidden /> Cripto / USDT
            </button>
            <button type="button" role="tab" aria-selected={tab === 'manual'} onClick={() => setTab('manual')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide transition ${tab === 'manual' ? 'bg-noche text-gold dark:bg-gold dark:text-noche' : 'text-noche/60 hover:text-noche dark:text-papel/60 dark:hover:text-papel'}`}>
              <Banknote size={14} aria-hidden /> Pago externo
            </button>
          </div>

          {error && <p role="alert" className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-400">{error}</p>}
          {done && (
            <p role="status" className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {done} <button type="button" onClick={() => setDone(null)} className="ml-2 font-bold underline">Entendido</button>
            </p>
          )}

          {tab === 'crypto' ? (
            <div className="card mt-3 p-6" role="tabpanel">
              <p className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-widest text-noche/60 dark:text-papel/60"><Wallet size={16} className="text-naranja dark:text-gold" aria-hidden /> NOWPayments — pago en cripto</p>
              <p className="mt-2 text-[13px] leading-relaxed text-noche/80 dark:text-papel/80">
                Total a pagar: <strong>${price} USD</strong> en USDT (TRC20/BEP20), Bitcoin u otras monedas disponibles en la factura.
                Serás redirigido a una factura segura de NOWPayments. Al confirmarse la transacción, <strong>tu plan se activa automáticamente</strong> (te notificamos en tu ficha y por WhatsApp).
              </p>
              <button type="button" onClick={payWithCrypto} disabled={busy} className="btn-gold mt-4 w-full text-sm">
                {busy ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <Lock size={16} aria-hidden />}
                Pagar ${price} USD con cripto
              </button>
              <p className="mt-2 text-center text-[10px] uppercase tracking-widest text-noche/45 dark:text-papel/45">Verificado en cadena · Sin custodia de tus llaves</p>
              {!USDT_WALLET && !BINANCE_PAY_ID && (
                <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                  Si el pago automático no está disponible aún, usa la pestaña <strong>Pago externo</strong> con USDT o Binance Pay y registra tu referencia.
                </p>
              )}
            </div>
          ) : (
            <form className="card mt-3 p-6" role="tabpanel" onSubmit={submitManual}>
              <p className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-widest text-noche/60 dark:text-papel/60"><CreditCard size={16} className="text-naranja dark:text-gold" aria-hidden /> Pago externo — confirma y registra</p>

              {/* Instrucciones por método (solo enlaces de pago públicos del comercio/externos) */}
              <div className="mt-2 rounded-xl border border-noche/10 bg-noche/[0.03] p-3 text-[11px] leading-relaxed text-noche/80 dark:border-white/10 dark:bg-white/[0.03] dark:text-papel/80">
                <label htmlFor="metodo" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">Método</label>
                <select id="metodo" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="input-base !py-2 text-xs">
                  {MANUAL_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABEL[m]}</option>)}
                </select>
                <div className="mt-2 space-y-1.5">
                  {method === 'airtm' && (AIRTM_LINK
                    ? <a className="inline-flex items-center gap-1.5 font-bold text-naranja hover:underline dark:text-gold" href={AIRTM_LINK} target="_blank" rel="noopener noreferrer">Pagar con Airtm (enlace de pago) <ExternalLink size={11} aria-hidden /></a>
                    : <span>Solicita tu enlace Airtm por WhatsApp con el monto exacto (${price} USD).</span>)}
                  {method === 'uglycash' && (UGLYCASH_LINK
                    ? <a className="inline-flex items-center gap-1.5 font-bold text-naranja hover:underline dark:text-gold" href={UGLYCASH_LINK} target="_blank" rel="noopener noreferrer">Pagar con Uglycash (enlace de pago) <ExternalLink size={11} aria-hidden /></a>
                    : <span>Solicita tu enlace Uglycash por WhatsApp con el monto exacto (${price} USD).</span>)}
                  {method === 'card_link' && (CARD_LINK
                    ? <a className="inline-flex items-center gap-1.5 font-bold text-naranja hover:underline dark:text-gold" href={CARD_LINK} target="_blank" rel="noopener noreferrer">Pagar con tarjeta / Google Pay / PayPal <ExternalLink size={11} aria-hidden /></a>
                    : <span>Escríbenos y te enviamos un enlace de pago con tarjeta/Google Pay/PayPal.</span>)}
                  {method === 'usdt' && (USDT_WALLET
                    ? <span className="flex flex-wrap items-center gap-2">Envía <strong>${price} USDT</strong> a la billetera <code className="rounded bg-noche/10 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/10">{USDT_WALLET}</code><button type="button" onClick={() => copy('wallet', USDT_WALLET)} className="rounded-md p-1 hover:bg-noche/10 dark:hover:bg-white/10" aria-label="Copiar billetera">{copied === 'wallet' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}</button></span>
                    : <span>Solicita la dirección USDT (TRC20/BEP20) por WhatsApp; nunca compartiremos otra por canales no oficiales.</span>)}
                  {method === 'binance_pay' && (BINANCE_PAY_ID
                    ? <span className="flex flex-wrap items-center gap-2">Binance Pay ID: <code className="rounded bg-noche/10 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/10">{BINANCE_PAY_ID}</code><button type="button" onClick={() => copy('binance', BINANCE_PAY_ID)} className="rounded-md p-1 hover:bg-noche/10 dark:hover:bg-white/10" aria-label="Copiar Binance Pay ID">{copied === 'binance' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}</button></span>
                    : <span>Solicita nuestro Binance Pay ID por WhatsApp (moneda: USD).</span>)}
                  {method === 'pago_movil' && (pagoMovil
                    ? <span>Pago Móvil: <strong>{pagoMovil.bank}</strong> · {pagoMovil.phone} · {pagoMovil.id}. Titular: Nexo Tiendas. Monto: equivalente en Bs. al cambio del día (${price} USD).</span>
                    : <span>Solicita los datos de Pago Móvil por WhatsApp; te los enviamos de inmediato.</span>)}
                  {method === 'otro' && <span>Indica el método en la referencia y te confirmamos por WhatsApp.</span>}
                </div>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="co-ref" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">Referencia / operación *</label>
                  <input id="co-ref" required value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} placeholder="Ej.: 0039281765 · TXID · ID Airtm…" className="input-base font-mono" />
                </div>
                <div>
                  <label htmlFor="co-contact" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">WhatsApp o correo</label>
                  <input id="co-contact" value={payerContact} onChange={(e) => setPayerContact(e.target.value)} maxLength={120} placeholder="+58 412 555 0100" className="input-base" />
                </div>
                <div>
                  <label htmlFor="co-nota" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">Nota (opcional)</label>
                  <input id="co-nota" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} placeholder="Últimos 4 dígitos, titular…" className="input-base" />
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-gold mt-3 w-full text-sm">
                {busy ? <Loader2 size={16} aria-hidden className="animate-spin" /> : <Check size={16} aria-hidden />}
                Registrar pago de ${price} USD
              </button>
              <p className="mt-2 text-center text-[10px] uppercase tracking-widest text-noche/45 dark:text-papel/45">Validación manual ≤ 24h hábiles · Activa en cuanto aprobemos</p>
            </form>
          )}
        </section>
      </div>

      {/* Ayuda directa */}
      <div className="mt-8 flex flex-col items-start justify-between gap-3 rounded-2xl border border-noche/10 p-4 text-xs text-noche/70 dark:border-white/10 dark:text-papel/75 sm:flex-row sm:items-center">
        <p>¿Prefieres resolverlo con un humano? Te ayudamos en minutos.</p>
        <a href={whatsappLink(`Hola Nexo Tiendas, quiero activar el Plan ${PLANS[plan].label} (${price} USD). Mi tienda: ${storeSlug || businessName || '(nueva)'}.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-bold text-emerald-700 hover:underline dark:text-emerald-400">
          <MessageCircle size={16} aria-hidden /> Hablar por WhatsApp
        </a>
      </div>
      <p className="mt-4 text-center text-[10px] text-noche/40 dark:text-papel/40">Nexo Tiendas es un directorio informativo; los cobros de planes se registran y concilian antes de activar cualquier beneficio. {SITE_URL.replace('https://', '')} verifica cada referencia.</p>
    </div>
  )
}
