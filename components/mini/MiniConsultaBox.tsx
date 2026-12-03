'use client'
// ── Portal de consulta por código (público, sin cuenta) ───────────
// Expone SOLO el resumen de la cuenta de ese código (sin teléfonos ni GPS).
import { useState } from 'react'
import { SearchCode, Loader2, Receipt, Wallet, CalendarClock, ShoppingBag, CreditCard, AlertTriangle, ShieldCheck } from 'lucide-react'
import { fmtUsd, fmtBs, fmtDateTime, fmtDate, ACCOUNT_LABEL, type AccountState } from '@/lib/mini/shared'

interface TimelineEntry { type: 'compra' | 'pago'; at: string; label: string; amount_usd: number; bcv_rate: number; due_date: string | null }
interface ConsultaResult {
  ok: true
  business: { name: string; status: string }
  client: { name: string; alias: string; code: string }
  account: {
    estado: AccountState; total_compras_usd: number; total_abonos_usd: number; saldo_usd: number
    saldo_bs: number | null; bcv_rate: number | null; bcv_official_date: string | null; bcv_stale: boolean
    next_due: string | null
  }
  last_order: { at: string; items: string; total_usd: number; bcv_rate: number } | null
  timeline: TimelineEntry[]
}

const CHIP: Record<AccountState, string> = {
  al_dia: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-400',
  abonado: 'border-amber-400/50 bg-amber-500/10 text-amber-400',
  pendiente: 'border-red-400/50 bg-red-500/10 text-red-400',
}

export function MiniConsultaBox() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ConsultaResult | null>(null)

  const consult = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const clean = code.trim().toUpperCase()
    if (!/^[A-Z0-9]{4,10}$/.test(clean)) { setError('El código tiene 4 a 10 caracteres (letras y números).'); return }
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/mini/consulta', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean }),
      })
      const json = await res.json() as ConsultaResult | { ok: false; error: string }
      if (!json.ok) { setError(('error' in json && json.error) || 'No se pudo consultar.'); setResult(null) }
      else setResult(json)
    } catch {
      setError('Sin conexión. Revisa tu señal e intenta de nuevo.')
    } finally { setLoading(false) }
  }

  return (
    <section aria-labelledby="consulta-title" className="rounded-3xl border border-gold/35 bg-noche p-5 text-papel">
      <h2 id="consulta-title" className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.25em] text-gold"><SearchCode size={15} aria-hidden /> Consulta tu cuenta</h2>
      <p className="mt-1 text-[10px] leading-relaxed text-papel/60">Sin crear cuenta ni contraseñas. Ingresa tu código de cliente (el que te dio tu vendedor):</p>
      <form onSubmit={consult} className="mt-3 flex gap-2">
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

      {result && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <p className="text-[11px] font-bold text-papel/75">Hola, <span className="text-white">{result.client.alias || result.client.name}</span> · código {result.client.code}</p>
            <span className={`rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest ${CHIP[result.account.estado]}`}>{ACCOUNT_LABEL[result.account.estado]}</span>
          </div>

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
        </div>
      )}
    </section>
  )
}
