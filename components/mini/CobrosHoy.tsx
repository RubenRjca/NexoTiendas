'use client'
// ── Módulo Cobros de Hoy (recordatorios y ruta) ───────────────────
import { useMemo, useState } from 'react'
import { HandCoins, Send, X, Loader2, AlertTriangle, CheckCircle2, Undo2, BadgeCheck, Clock, CalendarClock } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { SITE_URL } from '@/lib/constants'
import { clientBalance, accountState, ACCOUNT_LABEL, fmtUsd, fmtBs, waLink, todayISO, diffDays, fmtDate } from '@/lib/mini/shared'
import type { MiniData, MiniClient } from '@/components/mini/mini-types'

export function CobrosHoy({ data }: { data: MiniData }) {
  const { store, clients, orders, payments, bcvRate, reload } = data
  const [payTarget, setPayTarget] = useState<MiniClient | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const enriched = useMemo(() => {
    return clients.map((c) => {
      const cOrders = orders.filter((o) => o.client_id === c.id && !o.voided)
      const cPayments = payments.filter((p) => p.client_id === c.id && !p.voided)
      const saldo = clientBalance(cOrders, cPayments)
      const oldestDue = cOrders.reduce<string | null>((min, o) => (!min || o.due_date < min ? o.due_date : min), null)
      const due = c.next_due ?? oldestDue
      return { client: c, saldo, due, state: accountState(saldo, cPayments.length), overdue: due ? diffDays(due, todayISO()) : null }
    })
  }, [clients, orders, payments])

  const today = todayISO()
  const dueRows = useMemo(() => enriched
    .filter((r) => r.saldo > 0.009 && r.due && r.due <= today)
    .sort((a, b) => (a.client.zone.localeCompare(b.client.zone)) || String(a.due).localeCompare(String(b.due))),
    [enriched, today])
  const laterRows = useMemo(() => enriched
    .filter((r) => r.saldo > 0.009 && (!r.due || r.due > today))
    .sort((a, b) => String(a.due ?? '9999').localeCompare(String(b.due ?? '9999')))
    .slice(0, 12),
    [enriched, today])

  // Mensaje cordial de recordatorio (ruta / pago antes de la visita)
  const reminderText = (c: MiniClient, saldo: number) => [
    `¡Hola ${c.alias || c.name}! 👋`,
    `Te saluda *${store.name}*.`,
    `Tienes un saldo pendiente de *${fmtUsd(saldo)}* (≈ ${fmtBs(saldo, bcvRate)}).`,
    `Voy en ruta por tu zona 🚚 — si prefieres, envíame captura del Pago Móvil antes de la visita y con gusto lo registro.`,
    `Tu código de consulta: *${c.code}* · ${SITE_URL}/mini/${store.slug}`,
  ].join('\n')

  const voidLastMovement = async (c: MiniClient) => {
    const sb = getSupabaseBrowser(); if (!sb) return
    const lastOrder = orders.filter((o) => o.client_id === c.id && !o.voided)[0] ?? null
    const lastPayment = payments.filter((p) => p.client_id === c.id && !p.voided)[0] ?? null
    const candidates = [lastOrder && { kind: 'orden' as const, at: lastOrder.created_at, id: lastOrder.id, label: `orden ${fmtUsd(Number(lastOrder.total_usd))} (${fmtDate(lastOrder.created_at)})` },
                        lastPayment && { kind: 'pago' as const, at: lastPayment.created_at, id: lastPayment.id, label: `pago ${fmtUsd(Number(lastPayment.amount_usd))} (${fmtDate(lastPayment.created_at)})` }]
      .filter(Boolean) as { kind: 'orden' | 'pago'; at: string; id: string; label: string }[]
    const latest = candidates.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]
    if (!latest) { setError(`${c.name}: no hay movimientos para anular.`); return }
    if (!window.confirm(`¿Anular el último movimiento de ${c.name}?\n\n${latest.label}\n\nQuedará registrado en la auditoría (no se borra el historial).`)) return
    setBusyId(c.id); setError(null)
    const table = latest.kind === 'orden' ? 'mini_orders' : 'mini_payments'
    const { error: updErr } = await sb.from(table).update({ voided: true, voided_at: new Date().toISOString(), void_reason: 'Anulación manual desde /mini' }).eq('id', latest.id)
    if (updErr) { setError(updErr.message); setBusyId(null); return }
    await sb.from('mini_activity').insert({ store_id: store.id, kind: 'void', summary: `Anulada ${latest.label} de ${c.name}` })
    await reload()
    setBusyId(null)
  }

  const totalPending = useMemo(() => dueRows.reduce((s, r) => s + r.saldo, 0), [dueRows])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-noche/10 bg-white px-4 py-3 dark:border-white/10 dark:bg-noche-800">
        <div>
          <h2 className="font-display text-sm font-extrabold text-noche dark:text-white">Hoy · {new Date().toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
          <p className="text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{dueRows.length} {dueRows.length === 1 ? 'cobro pendiente' : 'cobros pendientes'} · {fmtUsd(totalPending)}</p>
        </div>
        <HandCoins size={26} className="text-naranja dark:text-gold" aria-hidden />
      </div>

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

      {dueRows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-noche/15 px-5 py-8 text-center dark:border-white/15">
          <CheckCircle2 size={34} className="mx-auto text-emerald-500" aria-hidden />
          <p className="mt-2 font-display text-sm font-extrabold text-noche dark:text-white">Nada pendiente por cobrar hoy 🎉</p>
          <p className="mt-1 text-[11px] text-noche/55 dark:text-papel/55">Cuando un cliente llegue a su fecha de cobro o se atrase, aparecerá aquí, ordenado por zona.</p>
        </div>
      ) : (
        <ul className="space-y-2">{dueRows.map(({ client, saldo, due, overdue }) => (
          <li key={client.id} className="rounded-2xl border border-noche/10 bg-white p-3 dark:border-white/10 dark:bg-noche-800">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-noche dark:text-white">{client.name}{client.alias ? <span className="font-semibold text-noche/50 dark:text-papel/50"> · “{client.alias}”</span> : null}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">
                  <span className="rounded-full border border-noche/15 px-2 py-0.5 dark:border-white/15">{client.zone || 'Sin zona'}</span>
                  <span>{client.code}</span>
                  {overdue != null && overdue > 0 && <span className="flex items-center gap-1 text-red-500"><Clock size={10} aria-hidden /> {overdue === 1 ? '1 día vencido' : `${overdue} días vencido`}</span>}
                  {overdue === 0 && <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400"><CalendarClock size={10} aria-hidden /> Vence hoy</span>}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-lg font-extrabold leading-none text-red-500">{fmtUsd(saldo)}</p>
                <p className="mt-1 text-[9px] font-semibold text-noche/50 dark:text-papel/50">{fmtBs(saldo, bcvRate)}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {client.phone && (
                <a href={waLink(client.phone, reminderText(client, saldo))} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"><Send size={13} aria-hidden /> Avisar por WhatsApp</a>
              )}
              <button type="button" onClick={() => setPayTarget(client)} className="flex items-center gap-1.5 rounded-xl bg-noche px-3 py-2 text-[11px] font-bold text-gold transition hover:opacity-90 dark:bg-gold dark:text-noche"><HandCoins size={13} aria-hidden /> Registrar pago</button>
              <button type="button" onClick={() => void voidLastMovement(client)} disabled={busyId === client.id} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche/60 transition hover:text-red-500 dark:border-white/15 dark:text-papel/60" title="Anular el último movimiento de este cliente (con auditoría)">
                {busyId === client.id ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Undo2 size={13} aria-hidden />} Anular último
              </button>
            </div>
          </li>
        ))}</ul>
      )}

      {laterRows.length > 0 && (
        <details className="rounded-2xl border border-noche/10 bg-white dark:border-white/10 dark:bg-noche-800">
          <summary className="cursor-pointer px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-noche/60 dark:text-papel/60">Próximos cobros ({laterRows.length})</summary>
          <ul className="divide-y divide-noche/8 border-t border-noche/10 dark:divide-white/8 dark:border-white/10">
            {laterRows.map(({ client, saldo, due }) => (
              <li key={client.id} className="flex items-center justify-between gap-2 px-4 py-2">
                <span className="min-w-0"><span className="block truncate text-[11px] font-bold text-noche dark:text-white">{client.name}</span><span className="block text-[9px] font-semibold uppercase tracking-widest text-noche/45 dark:text-papel/45">{client.zone || 'Sin zona'} · vence {fmtDate(due ?? '')}</span></span>
                <span className="shrink-0 font-display text-xs font-extrabold text-noche dark:text-white">{fmtUsd(saldo)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {payTarget && (
        <PaymentModal
          data={data}
          client={payTarget}
          saldo={enriched.find((r) => r.client.id === payTarget.id)?.saldo ?? 0}
          onClose={() => setPayTarget(null)}
          onSaved={async () => { setPayTarget(null); await reload() }}
        />
      )}
    </div>
  )
}

// ── Registrar pago / abono (con etiqueta Bs. a tasa BCV) ─────────
function PaymentModal({ data, client, saldo, onClose, onSaved }: { data: MiniData; client: MiniClient; saldo: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const { store, bcvRate, reload } = data
  const [kind, setKind] = useState<'abono' | 'completo'>('completo')
  const [amount, setAmount] = useState(saldo.toFixed(2))
  const [note, setNote] = useState('')
  const [newDue, setNewDue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parsed = Number(amount)
  const valid = Number.isFinite(parsed) && parsed > 0
  const remaining = valid ? Math.max(0, Math.round((saldo - parsed) * 100) / 100) : saldo

  const submit = async () => {
    if (!valid) { setError('Ingresa un monto en USD mayor a 0.'); return }
    if (bcvRate == null) { setError('Tasa BCV no disponible. No se puede registrar el pago con integridad histórica.'); return }
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true); setError(null)
    const finalAmount = kind === 'completo' ? saldo : Math.min(parsed, saldo) // completo liquida exacto
    const { error: insErr } = await sb.from('mini_payments').insert({
      store_id: store.id, client_id: client.id, amount_usd: finalAmount,
      bcv_rate: bcvRate, kind, note: note.trim().slice(0, 160),
    })
    if (insErr) { setError(insErr.message); setSaving(false); return }
    const cleared = kind === 'completo' || saldo - finalAmount <= 0.009
    await sb.from('mini_clients').update({ next_due: cleared ? null : (newDue || client.next_due) }).eq('id', client.id)
    await sb.from('mini_activity').insert({ store_id: store.id, kind: 'payment', summary: `${kind === 'completo' ? 'Pago completo' : 'Abono'} ${fmtUsd(finalAmount)} de ${client.name}` })
    await reload()
    setSaving(false)
    await onSaved()
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Registrar pago de ${client.name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-3xl border border-noche/10 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-noche-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">Registrar pago</p>
            <h3 className="truncate font-display text-lg font-extrabold text-noche dark:text-white">{client.name}</h3>
            <p className="text-[10px] font-semibold text-noche/55 dark:text-papel/55">Saldo actual: <b>{fmtUsd(saldo)}</b> ({fmtBs(saldo, bcvRate)})</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-xl border border-noche/15 p-2 text-noche/60 dark:border-white/15 dark:text-papel/60"><X size={17} aria-hidden /></button>
        </div>

        <div role="radiogroup" aria-label="Tipo de pago" className="mt-3 grid grid-cols-2 gap-1.5">
          {([
            { id: 'completo', label: 'Pago completo', sub: 'Liquida todo' },
            { id: 'abono', label: 'Abono parcial', sub: 'Descuenta del saldo' },
          ] as const).map(({ id, label, sub }) => (
            <button key={id} role="radio" aria-checked={kind === id} onClick={() => { setKind(id); if (id === 'completo') setAmount(saldo.toFixed(2)) }} className={`rounded-xl border px-3 py-2.5 text-left transition ${kind === id ? 'border-gold bg-gold/15' : 'border-noche/15 dark:border-white/15'}`}>
              <span className="block font-display text-[11px] font-extrabold text-noche dark:text-white">{label}</span>
              <span className="block text-[9px] font-semibold text-noche/50 dark:text-papel/50">{sub}</span>
            </button>
          ))}
        </div>

        <label htmlFor="pay-amount" className="mt-3 block text-[10px] font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">Monto en USD</label>
        <input id="pay-amount" autoFocus type="number" min="0" step="0.01" inputMode="decimal" value={amount} disabled={kind === 'completo'} onChange={(e) => setAmount(e.target.value)} className="input-base mt-1 text-right font-display text-xl font-extrabold disabled:opacity-60" />
        <p aria-live="polite" className="mt-1 text-right text-[11px] font-bold text-naranja dark:text-gold">{fmtBs(valid ? parsed : 0, bcvRate)}{bcvRate ? ' · BCV' : ''}</p>
        {kind === 'abono' && <p className="mt-0.5 text-right text-[10px] font-semibold text-noche/50 dark:text-papel/50">Quedaría: <b>{fmtUsd(remaining)}</b></p>}

        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} placeholder="Nota (opcional, ej. Pago Móvil, Zelle…)" className="input-base mt-2" aria-label="Nota del pago" />
        {kind === 'abono' && (
          <>
            <label htmlFor="pay-due" className="mt-2 block text-[10px] font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">Nueva próxima fecha de cobro (opcional)</label>
            <input id="pay-due" type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} className="input-base mt-1" />
          </>
        )}

        {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
        <button type="button" onClick={() => void submit()} disabled={saving || !valid} className="btn-gold mt-3 w-full !py-3.5" aria-busy={saving}>
          {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <BadgeCheck size={17} aria-hidden />} {kind === 'completo' ? 'Confirmar pago completo' : 'Registrar abono'}
        </button>
        <p className="mt-2 text-center text-[9px] font-semibold uppercase tracking-widest text-noche/40 dark:text-papel/40">Tasa BCV del día guardada con este pago</p>
      </div>
    </div>
  )
}
