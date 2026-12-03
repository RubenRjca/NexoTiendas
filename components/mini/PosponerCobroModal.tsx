'use client'
// ── Posponer cobro (prórroga) con atajos + recargo opcional ─────
// Por defecto $0.00. Si el cliente está en riesgo (mora ≥7d o 2+
// prórrogas sin abonar) exige excepción explícita auditada.
import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, X, Loader2, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { addDaysISO, todayISO, fmtUsd, fmtBs, fmtDate, isHighRisk } from '@/lib/mini/shared'
import { clientMoraDays, fetchProrrogasSinAbono, lastPaymentAtOf } from '@/lib/mini/risk'
import type { MiniData } from '@/components/mini/mini-types'

export function PosponerCobroModal({ data, clientId, onClose, onDone }: { data: MiniData; clientId: string; onClose: () => void; onDone: () => Promise<void> }) {
  const { store, clients, orders, payments, bcvRate, reload } = data
  const client = clients.find((c) => c.id === clientId) ?? null
  const [shortcut, setShortcut] = useState<1 | 3 | 5 | 7 | 'custom'>(5)
  const [customDate, setCustomDate] = useState(() => addDaysISO(todayISO(), 5))
  const [addCharge, setAddCharge] = useState(false)
  const [charge, setCharge] = useState('')
  const [prorrogas, setProrrogas] = useState(0)
  const [riskAck, setRiskAck] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const moraDays = useMemo(() => clientMoraDays(orders, clientId), [orders, clientId])
  const highRisk = isHighRisk(moraDays, prorrogas)

  useEffect(() => {
    const sb = getSupabaseBrowser(); if (!sb) return
    void fetchProrrogasSinAbono(sb, store.id, clientId, lastPaymentAtOf(payments, clientId)).then(setProrrogas)
  }, [store.id, clientId, payments])

  if (!client) return null

  const newDue = shortcut === 'custom' ? customDate : addDaysISO(client.next_due && client.next_due > todayISO() ? client.next_due : todayISO(), shortcut)
  const chargeUsd = addCharge && charge.trim() ? Number(charge) : 0
  const chargeValid = !addCharge || (Number.isFinite(chargeUsd) && chargeUsd >= 0 && chargeUsd <= 500)
  const canSave = Boolean(newDue) && newDue >= todayISO() && chargeValid && (!highRisk || riskAck) && !saving && (!addCharge || chargeUsd === 0 || bcvRate != null)

  const save = async () => {
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true); setError(null)
    try {
      const { error: updErr } = await sb.from('mini_clients').update({ next_due: newDue }).eq('id', client.id)
      if (updErr) throw new Error(updErr.message)
      if (chargeUsd > 0) {
        if (bcvRate == null) throw new Error('Sin tasa BCV no se puede aplicar recargo. Desmarca el recargo o fija la tasa.')
        const { error: insErr } = await sb.from('mini_orders').insert({
          store_id: store.id, client_id: client.id,
          items: [{ name: 'Recargo por prórroga de cobro', qty: 1, unitPrice: chargeUsd, amount: Math.round(chargeUsd * 100) / 100 }],
          items_summary: 'Recargo por prórroga',
          total_usd: Math.round(chargeUsd * 100) / 100, bcv_rate: bcvRate, freq: 'fecha_exacta', due_date: newDue,
        })
        if (insErr) throw new Error(insErr.message)
      }
      await sb.from('mini_activity').insert({ store_id: store.id, client_id: client.id, kind: 'prorroga', summary: `Prórroga de ${client.name}: cobro movido a ${fmtDate(newDue)}${chargeUsd > 0 ? ` · recargo ${fmtUsd(chargeUsd)}` : ' · sin costo'}` })
      if (highRisk && riskAck) {
        await sb.from('mini_activity').insert({ store_id: store.id, client_id: client.id, kind: 'excepcion_riesgo', summary: `Excepción de riesgo autorizada por el vendedor a ${client.name} (${moraDays > 0 ? `${moraDays}d de mora` : 'sin mora'} · ${prorrogas} prórroga(s) sin abonar)` })
      }
      await reload()
      await onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo posponer el cobro.')
      setSaving(false)
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Posponer cobro de ${client.name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-papel p-5 dark:bg-noche-800">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">Prórroga de cobro</p>
            <h3 className="font-display text-lg font-extrabold text-noche dark:text-white">{client.name}</h3>
            <p className="mt-0.5 text-[10px] font-semibold text-noche/55 dark:text-papel/55">Cobro actual: <b>{client.next_due ? fmtDate(client.next_due) : 'sin fecha'}</b>{moraDays > 0 ? <> · <span className="text-red-500">{moraDays}d de mora</span></> : null}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-xl border border-noche/15 p-2 text-noche/60 dark:border-white/15 dark:text-papel/60"><X size={17} aria-hidden /></button>
        </div>

        <fieldset className="mt-3">
          <legend className="text-[10px] font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">Posponer</legend>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5">
            {([1, 3, 5, 7] as const).map((d) => (
              <button key={d} type="button" onClick={() => setShortcut(d)} aria-pressed={shortcut === d} className={`min-h-11 rounded-xl border text-[12px] font-extrabold transition ${shortcut === d ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/15 text-noche/60 dark:border-white/15 dark:text-papel/60'}`}>+{d} días</button>
            ))}
            <button type="button" onClick={() => setShortcut('custom')} aria-pressed={shortcut === 'custom'} className={`min-h-11 rounded-xl border text-[11px] font-extrabold transition ${shortcut === 'custom' ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/15 text-noche/60 dark:border-white/15 dark:text-papel/60'}`}>Fecha<br />exacta</button>
          </div>
          {shortcut === 'custom' && <input type="date" min={todayISO()} value={customDate} onChange={(e) => setCustomDate(e.target.value)} className="input-base mt-1.5" aria-label="Nueva fecha de cobro" />}
          <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-noche/60 dark:text-papel/60"><CalendarClock size={12} aria-hidden /> Nuevo cobro: <b className="text-noche dark:text-white">{newDue ? fmtDate(newDue) : 'elige una fecha'}</b></p>
        </fieldset>

        <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-xl border border-noche/10 px-3 py-2.5 text-[11px] font-semibold text-noche/75 transition hover:border-gold dark:border-white/10 dark:text-papel/80">
          <input type="checkbox" className="h-4 w-4 accent-[#d4a017]" checked={addCharge} onChange={(e) => setAddCharge(e.target.checked)} />
          Aplicar recargo por prórroga (opcional, por voluntad propia)
        </label>
        {addCharge && (
          <div className="mt-1.5 flex items-center gap-2">
            <input value={charge} onChange={(e) => setCharge(e.target.value.replace(/[^0-9.]/g, '').slice(0, 6))} inputMode="decimal" placeholder="Recargo USD (ej. 1.00)" aria-label="Recargo en USD" className="input-base flex-1" />
            {chargeUsd > 0 && bcvRate != null && <span className="shrink-0 text-[10px] font-semibold text-noche/55 dark:text-papel/55">≈ {fmtBs(chargeUsd, bcvRate)}</span>}
          </div>
        )}

        {highRisk && (
          <div role="alert" className="mt-3 rounded-2xl border border-red-500/45 bg-red-500/10 p-3">
            <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-red-600 dark:text-red-400"><ShieldAlert size={13} aria-hidden /> Alerta de riesgo / mora</p>
            <p className="mt-1 text-[10px] leading-snug text-red-600/90 dark:text-red-300/90">Este cliente {moraDays > 0 ? <>acumula <b>{moraDays} días de mora</b></> : null}{moraDays > 0 && prorrogas > 0 ? ' y ' : null}{prorrogas > 0 ? <><b>{prorrogas} prórroga(s) sin abonar</b></> : null}. Recomendado: no seguir posponiendo ni acumulando fiado; conviene un abono real.</p>
            <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/5 px-3 py-2 text-[10px] font-bold text-red-700 dark:text-red-300">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-red-600" checked={riskAck} onChange={(e) => setRiskAck(e.target.checked)} />
              Continuar de todas formas: aplico excepción bajo mi responsabilidad (queda registrado en auditoría)
            </label>
          </div>
        )}

        {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
        <button type="button" onClick={() => void save()} disabled={!canSave} className="btn-gold mt-4 flex w-full !py-3.5 disabled:opacity-40" aria-busy={saving}>
          {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <CheckCircle2 size={17} aria-hidden />} {chargeUsd > 0 ? `Posponer y aplicar recargo ${fmtUsd(chargeUsd)}` : 'Posponer cobro (sin costo)'}
        </button>
      </div>
    </div>
  )
}
