'use client'
// ── Experiencia del cliente en la paginita pública ────────────────
// Catálogo con "arma tu pedido" (enviar por la página o por WhatsApp),
// consulta de cuenta con código, memoria persistente (localStorage),
// "Mostrar mi QR" y lista de pendientes. Sin cuenta ni contraseñas.
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SearchCode, Loader2, Receipt, Wallet, CalendarClock, ShoppingBag, CreditCard, AlertTriangle, ShieldCheck,
  Minus, Plus, ShoppingCart, Send, MessageCircle, QrCode, CheckCircle2, RefreshCw, Trash2, NotebookPen, BadgeCheck, Smartphone,
} from 'lucide-react'
import { fmtUsd, fmtBs, fmtDateTime, fmtDate, ACCOUNT_LABEL, ORDER_STATE_LABEL, waOrderText, waLink, type AccountState } from '@/lib/mini/shared'
import { ClientQR } from '@/components/mini/ClientQR'
import { ReportarFallaButton } from '@/components/ReportarFalla'
import { loadAccountCache, saveAccountCache, clearAccountCache, type CachedAccount } from '@/lib/mini/client-cache'

export interface StorefrontProduct { id: string; name: string; price_usd: number; unit: string | null; stock_qty: number | null }

interface TimelineEntry { type: 'compra' | 'pago'; at: string; label: string; amount_usd: number; bcv_rate: number; due_date: string | null }
interface PendingOrder { id: string; state: string; items_summary: string; total_usd: number; note: string; created_at: string; due_date: string }
interface ConsultaResult {
  ok: true
  business: { name: string; status: string }
  client: { name: string; alias: string; code: string }
  account: {
    estado: AccountState; total_compras_usd: number; total_abonos_usd: number; saldo_usd: number
    saldo_bs: number | null; bcv_rate: number | null; bcv_official_date: string | null; bcv_stale: boolean
    next_due: string | null
  }
  pending_orders: PendingOrder[]
  last_order: { at: string; items: string; total_usd: number; bcv_rate: number } | null
  timeline: TimelineEntry[]
}

const CHIP: Record<AccountState, string> = {
  al_dia: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-400',
  abonado: 'border-amber-400/50 bg-amber-500/10 text-amber-400',
  pendiente: 'border-red-400/50 bg-red-500/10 text-red-400',
}

export function MiniClientExperience({ slug, storeName, whatsapp, products, rate, officialDate, stale }: {
  slug: string
  storeName: string
  whatsapp: string
  products: StorefrontProduct[]
  rate: number | null
  officialDate: string | null
  stale: boolean
}) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ConsultaResult | null>(null)
  const [cached, setCached] = useState<CachedAccount | null>(null)
  const [showQR, setShowQR] = useState(false)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [note, setNote] = useState('')
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [sentKind, setSentKind] = useState<'pedido' | 'encargo'>('pedido')
  const [sendError, setSendError] = useState<string | null>(null)

  const consult = useCallback(async (raw?: string) => {
    const clean = (raw ?? code).trim().toUpperCase()
    if (!/^[A-Z0-9]{4,10}$/.test(clean)) { setError('El código tiene 4 a 10 caracteres (letras y números).'); return }
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/mini/consulta', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean }),
      })
      const json = await res.json() as ConsultaResult | { ok: false; error: string }
      if (!json.ok) { setError(('error' in json && json.error) || 'No se pudo consultar.'); return }
      setResult(json)
      setCached(saveAndMakeCache(slug, json))
    } catch {
      setError('Sin conexión. Mostramos tus últimos datos guardados en este dispositivo.')
    } finally { setLoading(false) }
  }, [code, slug])

  function saveAndMakeCache(s: string, json: ConsultaResult): CachedAccount {
    const entry: Omit<CachedAccount, 'v'> = {
      slug: s, code: json.client.code,
      client_name: json.client.name, client_alias: json.client.alias,
      saved_at: new Date().toISOString(),
      summary: {
        estado: json.account.estado, saldo_usd: json.account.saldo_usd,
        total_compras_usd: json.account.total_compras_usd, total_abonos_usd: json.account.total_abonos_usd,
        next_due: json.account.next_due, bcv_rate: json.account.bcv_rate,
      },
    }
    saveAccountCache(entry)
    return { v: 1, ...entry }
  }

  // ── Carga inicial: ?c= de la URL o caché local (memoria persistente) ──
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('c')?.trim().toUpperCase() ?? ''
    const cache = loadAccountCache(slug)
    if (cache) setCached(cache)
    if (/^[A-Z0-9]{4,10}$/.test(param)) {
      setCode(param)
      void consult(param)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  const linkedCode = result?.client.code ?? cached?.code ?? (/^[A-Z0-9]{4,10}$/.test(code) ? code : null)
  const linkedName = result?.client.alias || result?.client.name || cached?.client_alias || cached?.client_name || 'Mi nombre'

  const cartItems = useMemo(() => products
    .map((p) => ({ ...p, qty: cart[p.id] ?? 0 }))
    .filter((p) => p.qty > 0), [products, cart])
  const hasEncargo = cartItems.some((i) => i.stock_qty === 0)
  const cartTotal = useMemo(() => Math.round(cartItems.reduce((s, i) => s + i.qty * i.price_usd, 0) * 100) / 100, [cartItems])
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0)

  const bump = (id: string, delta: number) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }))
  const addEncargo = (id: string) => setCart((c) => ({ ...c, [id]: Math.max(1, c[id] ?? 1) }))

  const sendWebOrder = async () => {
    if (!linkedCode || cartItems.length === 0 || sendState === 'sending') return
    setSendState('sending'); setSendError(null)
    try {
      const res = await fetch('/api/mini/pedido', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, code: linkedCode, note: note.trim().slice(0, 200), items: cartItems.map((i) => ({ productId: i.id, qty: i.qty })), commitment: hasEncargo }),
      })
      const json = await res.json() as { ok: boolean; error?: string }
      if (json.ok) { setSentKind(hasEncargo ? 'encargo' : 'pedido'); setSendState('sent'); setCart({}); setNote('') }
      else { setSendState('error'); setSendError(json.error ?? 'No se pudo enviar el pedido.') }
    } catch { setSendState('error'); setSendError('Sin conexión. Intenta por WhatsApp o de nuevo en unos minutos.') }
  }

  const waHref = whatsapp && linkedCode
    ? waLink(whatsapp, waOrderText(storeName, cartItems, cartTotal, linkedCode, linkedName, note))
    : null

  const forgetDevice = () => {
    clearAccountCache(slug); setCached(null); setResult(null); setCode(''); setShowQR(false)
  }

  // ═══════════ CATÁLOGO + CARRITO ═══════════
  return (
    <>
      <section aria-labelledby="catalogo-title">
        <div className="flex items-end justify-between gap-2">
          <h2 id="catalogo-title" className="font-display text-xs font-extrabold uppercase tracking-[0.25em] text-papel/60">Catálogo</h2>
          {rate != null && <p className="text-[9px] font-semibold uppercase tracking-widest text-papel/45">Bs. a tasa BCV {officialDate ?? ''}{stale ? ' · respaldo' : ''}</p>}
        </div>
        {products.length > 0 ? (
          <ul className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
            {products.map((p) => {
              const qty = cart[p.id] ?? 0
              const agotado = p.stock_qty === 0
              return (
                <li key={p.id} className={`rounded-2xl border p-3 ${agotado ? 'border-white/5 bg-white/[0.02] opacity-60' : 'border-white/10 bg-white/5'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold text-white">{p.name}</span>
                      {p.unit && <span className="block text-[9px] font-semibold text-papel/50">por {p.unit}</span>}
                      <span className="block text-[9px] font-semibold text-papel/45">{rate != null ? fmtBs(p.price_usd, rate) : 'Bs. —'}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-display text-base font-extrabold text-gold">${Number(p.price_usd).toFixed(2)}</span>
                      {agotado && <span className="mt-0.5 inline-block rounded-full border border-red-400/50 bg-red-500/10 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-red-300">Agotado</span>}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-end gap-2 border-t border-white/5 pt-2">
                    <button type="button" aria-label="Quitar uno" onClick={() => bump(p.id, -1)} disabled={qty === 0} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-papel transition enabled:hover:border-gold disabled:opacity-25"><Minus size={14} aria-hidden /></button>
                    <span aria-live="polite" className="w-6 text-center font-display text-sm font-extrabold text-white">{qty}</span>
                    {agotado ? (
                      <button type="button" onClick={() => addEncargo(p.id)} className="h-8 rounded-lg border border-violet-400/50 bg-violet-500/15 px-2.5 text-[9px] font-extrabold uppercase tracking-widest text-violet-300 transition hover:bg-violet-500/25">Encargar</button>
                    ) : (
                      <button type="button" aria-label="Agregar uno al pedido" onClick={() => bump(p.id, 1)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold text-noche transition hover:opacity-90"><Plus size={14} aria-hidden /></button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-3 rounded-2xl border border-dashed border-white/15 px-4 py-5 text-center text-[11px] text-papel/55">El vendedor aún no publicó productos. Pregunta por la ruta, ¡o consulta tu cuenta abajo!</p>
        )}

        {/* ── Barra de pedido (doble opción) ── */}
        {(cartCount > 0 || sendState === 'sent') && (
          <div className="mt-3 rounded-2xl border border-gold/40 bg-noche-800 p-4">
            {sendState === 'sent' ? (
              <div role="status" className="text-center">
                <CheckCircle2 size={30} className="mx-auto text-emerald-400" aria-hidden />
                <p className="mt-2 font-display text-sm font-extrabold text-white">{sentKind === 'encargo' ? '¡Encargo registrado!' : '¡Pedido enviado!'}</p>
                <p className="mt-1 text-[11px] leading-snug text-papel/65">{sentKind === 'encargo' ? 'Tu encargo quedó apartado para la próxima reposición. Cuando llegue el producto el vendedor te confirmará y deberás recibirlo en ruta.' : 'Tu vendedor lo revisará y te confirmará la entrega. Puedes seguir consultando tu cuenta con tu código.'}</p>
                <button type="button" onClick={() => setSendState('idle')} className="mt-3 rounded-xl border border-gold/40 px-4 py-2 text-[11px] font-bold text-gold">Hacer otro pedido</button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-gold"><ShoppingCart size={14} aria-hidden /> {hasEncargo ? 'Encargo' : 'Tu pedido'} · {cartCount} {cartCount === 1 ? 'producto' : 'productos'}</p>
                  <p className="font-display text-xl font-extrabold text-white">{fmtUsd(cartTotal)}{rate != null && <span className="block text-right text-[9px] font-semibold text-papel/50">{fmtBs(cartTotal, rate)}</span>}</p>
                </div>
                <label className="mt-2 block text-[9px] font-bold uppercase tracking-widest text-papel/50" htmlFor="pedido-note"><NotebookPen size={10} className="mr-1 inline" aria-hidden />Nota para el vendedor (opcional)</label>
                <input id="pedido-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ej. tocar el timbre dos veces, sin cilantro…" className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-white outline-none placeholder:text-papel/35 focus:border-gold" />
                {!linkedCode && <p className="mt-2 flex items-start gap-1.5 text-[10px] font-semibold text-amber-300"><AlertTriangle size={12} className="mt-0.5 shrink-0" aria-hidden /> Primero identifica tu cuenta abajo (tu código) para poder enviar el pedido.</p>}
                {hasEncargo && (
                  <div className="mt-2 rounded-xl border border-amber-400/40 bg-amber-500/10 p-2.5 text-[10px] leading-snug text-amber-200">
                    <p className="flex items-center gap-1.5 font-extrabold uppercase tracking-widest text-amber-300"><AlertTriangle size={12} aria-hidden /> Compromiso de encargo</p>
                    <p className="mt-1">Tu pedido incluye productos <b>agotados</b>. Al registrarlo, <b>queda apartado para la próxima reposición</b> y, una vez aprobado o en ruta por tu vendedor, <b>no es revocable a última hora y deberás recibirlo</b> cuando el vendedor visite tu zona.</p>
                  </div>
                )}
                {sendState === 'error' && sendError && <p role="alert" className="mt-2 flex items-start gap-1.5 text-[10px] font-semibold text-red-300"><AlertTriangle size={12} className="mt-0.5 shrink-0" aria-hidden /> {sendError}</p>}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => void sendWebOrder()} disabled={!linkedCode || sendState === 'sending'} className="btn-gold flex h-12 items-center justify-center gap-2 text-[11px] disabled:cursor-not-allowed disabled:opacity-40">
                    {sendState === 'sending' ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Send size={15} aria-hidden />} {hasEncargo ? 'Confirmar encargo (compromiso)' : 'Enviar pedido por la página'}
                  </button>
                  {waHref ? (
                    <a href={waHref} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-500/25"><MessageCircle size={15} aria-hidden /> Pedir por WhatsApp</a>
                  ) : (
                    <p className="flex h-12 items-center justify-center rounded-2xl border border-white/10 px-3 text-center text-[9px] font-semibold text-papel/40">{whatsapp ? 'Ingresa tu código para pedir por WhatsApp' : 'Esta tienda aún no registró su WhatsApp; envía tu pedido por la página.'}</p>
                  )}
                </div>
                <button type="button" onClick={() => { setCart({}); setNote('') }} className="mt-2 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-papel/40 transition hover:text-red-300"><Trash2 size={11} aria-hidden /> Vaciar pedido</button>
              </>
            )}
          </div>
        )}
      </section>

      {/* ═══════════ CONSULTA / MI CUENTA ═══════════ */}
      <section aria-labelledby="consulta-title" className="rounded-3xl border border-gold/35 bg-noche p-5 text-papel">
        <h2 id="consulta-title" className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.25em] text-gold"><SearchCode size={15} aria-hidden /> {result || cached ? 'Mi cuenta / Mis pendientes' : 'Consulta tu cuenta'}</h2>
        <p className="mt-1 text-[10px] leading-relaxed text-papel/60">Sin crear cuenta ni contraseñas. Ingresa tu código de cliente (el que te dio tu vendedor):</p>
        <form onSubmit={(e) => { e.preventDefault(); void consult() }} className="mt-3 flex gap-2">
          <label className="sr-only" htmlFor="consulta-code">Código de cliente</label>
          <input
            id="consulta-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
            placeholder="Ej. K7M2QX"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/10 px-4 text-center font-display text-lg font-extrabold uppercase tracking-[0.35em] text-gold placeholder:tracking-normal placeholder:text-papel/30 outline-none focus:border-gold"
          />
          <button type="submit" disabled={loading || code.length < 4} className="btn-gold h-12 shrink-0 !px-4 text-xs" aria-busy={loading}>
            {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : 'Consultar'}
          </button>
        </form>
        {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-300"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

        {/* Banner de datos guardos (offline / sin conexión ahora) */}
        {!result && cached && (
          <div className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
            <p className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-amber-300"><Smartphone size={11} aria-hidden /> Datos guardados en este dispositivo · {fmtDateTime(cached.saved_at)}</p>
            <p className="mt-1.5 text-[11px] font-semibold text-papel/85">Hola, <span className="text-white">{cached.client_alias || cached.client_name}</span> · código {cached.code}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5"><p className="text-[8px] font-bold uppercase tracking-widest text-papel/50">Saldo</p><p className="font-display text-lg font-extrabold text-white">{fmtUsd(cached.summary.saldo_usd)}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5"><p className="text-[8px] font-bold uppercase tracking-widest text-papel/50">Próximo cobro</p><p className="font-display text-xs font-extrabold leading-5 text-white">{cached.summary.next_due ? fmtDate(cached.summary.next_due) : 'Sin fecha'}</p></div>
            </div>
            <button type="button" onClick={() => void consult(cached.code)} className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-gold"><RefreshCw size={12} aria-hidden /> Actualizar con señal</button>
          </div>
        )}

        {result && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <p className="text-[11px] font-bold text-papel/75">Hola, <span className="text-white">{result.client.alias || result.client.name}</span> · código {result.client.code}</p>
              <span className={`rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest ${CHIP[result.account.estado]}`}>{ACCOUNT_LABEL[result.account.estado]}</span>
            </div>

            {/* Mis Pendientes (pedidos por confirmar / por entregar) */}
            {result.pending_orders.length > 0 && (
              <div className="rounded-2xl border border-violet-400/30 bg-violet-500/10 p-3">
                <p className="text-[8px] font-bold uppercase tracking-widest text-violet-300">Mis pendientes</p>
                <ul className="mt-1.5 divide-y divide-violet-400/15">
                  {result.pending_orders.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="min-w-0">
                        <span className="block text-[10px] font-extrabold uppercase tracking-widest text-violet-200">{ORDER_STATE_LABEL[o.state] ?? o.state}</span>
                        <span className="block truncate text-[10px] font-semibold text-papel/75">{o.items_summary}</span>
                      </span>
                      <span className="shrink-0 font-display text-[11px] font-extrabold text-white">{fmtUsd(o.total_usd)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-[8px] font-semibold text-papel/40">Tu vendedor te confirmará la entrega. Al recibir, escanea tu QR o muéstralo para cerrar el pedido.</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-papel/50"><Wallet size={10} aria-hidden /> Saldo pendiente</p>
                <p className="mt-1 font-display text-xl font-extrabold text-white">{fmtUsd(result.account.saldo_usd)}</p>
                <p className="text-[9px] font-semibold text-gold">{result.account.saldo_bs != null ? fmtBs(result.account.saldo_usd, result.account.bcv_rate) : 'Bs. — (tasa BCV no disponible)'}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-papel/50"><CalendarClock size={10} aria-hidden /> Próximo cobro</p>
                <p className="mt-1 font-display text-base font-extrabold leading-6 text-white">{result.account.next_due ? fmtDate(result.account.next_due) : 'Sin fecha acordada'}</p>
                <p className="text-[9px] font-semibold text-papel/50">{result.account.bcv_rate != null ? `Tasa BCV ${(result.account.bcv_official_date ?? '').trim()}${result.account.bcv_stale ? ' · respaldo' : ''}` : ''}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-papel/50"><ShoppingBag size={10} aria-hidden /> Compras</p>
                <p className="mt-1 font-display text-base font-extrabold text-white">{fmtUsd(result.account.total_compras_usd)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-papel/50"><CreditCard size={10} aria-hidden /> Abonos</p>
                <p className="mt-1 font-display text-base font-extrabold text-white">{fmtUsd(result.account.total_abonos_usd)}</p>
              </div>
            </div>

            {result.last_order && (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-papel/50"><Receipt size={10} aria-hidden /> Último pedido · {fmtDateTime(result.last_order.at)}</p>
                <p className="mt-1 text-[11px] font-semibold leading-snug text-papel/85">{result.last_order.items}</p>
                <p className="mt-1 text-[10px] font-extrabold text-gold">{fmtUsd(result.last_order.total_usd)}</p>
              </div>
            )}

            {/* Mostrar mi QR (respaldo alfanumérico debajo) */}
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-3 text-center">
              <button type="button" onClick={() => setShowQR((v) => !v)} aria-expanded={showQR} className="mx-auto flex items-center gap-2 rounded-xl border border-gold/50 px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-widest text-gold transition hover:bg-gold/10">
                <QrCode size={15} aria-hidden /> {showQR ? 'Ocultar mi QR' : 'Mostrar mi QR'}
              </button>
              {showQR && <div className="mt-3 flex justify-center border-t border-gold/20 pt-3"><ClientQR slug={slug} code={result.client.code} size={168} /></div>}
              <p className="mt-2 text-[8px] font-semibold uppercase tracking-widest text-papel/40">Tu vendedor escanea este código al entregarte</p>
            </div>

            <details className="rounded-2xl border border-white/10 bg-white/5">
              <summary className="cursor-pointer px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-papel/60">Historial ({result.timeline.length})</summary>
              <ul className="max-h-64 divide-y divide-white/8 overflow-y-auto border-t border-white/10">
                {result.timeline.length === 0 && <li className="px-4 py-4 text-center text-[11px] text-papel/50">Aún no hay movimientos.</li>}
                {result.timeline.map((t, i) => (
                  <li key={i} className="flex items-start justify-between gap-2 px-4 py-2">
                    <span className="min-w-0">
                      <span className={`block text-[10px] font-extrabold uppercase tracking-widest ${t.type === 'compra' ? 'text-sky-400' : 'text-emerald-400'}`}>{t.type === 'compra' ? 'Compra' : 'Pago'}{t.due_date ? ` · cobro ${fmtDate(t.due_date)}` : ''}</span>
                      <span className="block truncate text-[10px] font-semibold text-papel/70">{t.label}</span>
                      <span className="block text-[8px] font-semibold uppercase tracking-widest text-papel/40">{fmtDateTime(t.at)}</span>
                    </span>
                    <span className={`shrink-0 font-display text-[11px] font-extrabold ${t.type === 'compra' ? 'text-white' : 'text-emerald-400'}`}>{t.type === 'compra' ? '+' : '−'}{fmtUsd(t.amount_usd)}</span>
                  </li>
                ))}
              </ul>
            </details>

            <p className="flex items-center justify-center gap-1.5 text-[8px] font-semibold uppercase tracking-widest text-papel/35"><ShieldCheck size={10} aria-hidden /> Solo ves la cuenta de este código; tu teléfono y dirección no se muestran</p>
            <button type="button" onClick={forgetDevice} className="mx-auto flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-papel/35 transition hover:text-red-300"><Trash2 size={11} aria-hidden /> Olvidar mis datos en este dispositivo</button>
          </div>
        )}
        {!result && cached && (
          <>
            <div className="mt-3 rounded-2xl border border-gold/30 bg-gold/5 p-3 text-center">
              <button type="button" onClick={() => setShowQR((v) => !v)} aria-expanded={showQR} className="mx-auto flex items-center gap-2 rounded-xl border border-gold/50 px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-widest text-gold"><QrCode size={15} aria-hidden /> {showQR ? 'Ocultar mi QR' : 'Mostrar mi QR'}</button>
              {showQR && <div className="mt-3 flex justify-center border-t border-gold/20 pt-3"><ClientQR slug={slug} code={cached.code} size={168} /></div>}
            </div>
            <button type="button" onClick={forgetDevice} className="mx-auto mt-2 flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-papel/35 transition hover:text-red-300"><Trash2 size={11} aria-hidden /> Olvidar mis datos en este dispositivo</button>
          </>
        )}
        <div className="mt-4 flex justify-center border-t border-white/10 pt-3">
          <ReportarFallaButton role="cliente_mini" identifier={linkedCode ?? ''} variant="chip" />
        </div>
        {result && result.pending_orders.length === 0 && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[9px] font-semibold text-emerald-400/80"><BadgeCheck size={11} aria-hidden /> Sin pedidos pendientes por ahora</p>
        )}
      </section>
    </>
  )
}
