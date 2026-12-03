'use client'
// ── Módulo Cobros de Hoy (recordatorios y ruta) ───────────────────
import { useMemo, useState } from 'react'
import { HandCoins, Send, Loader2, AlertTriangle, CheckCircle2, Undo2, Clock, CalendarClock, NotebookPen } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { SITE_URL } from '@/lib/constants'
import { clientBalance, accountState, fmtUsd, fmtBs, waLink, todayISO, diffDays, fmtDate } from '@/lib/mini/shared'
import { PaymentModal } from '@/components/mini/PaymentModal'
import { PosponerCobroModal } from '@/components/mini/PosponerCobroModal'
import { NovedadModal } from '@/components/mini/NovedadModal'
import { restockItems } from '@/components/mini/stock'
import type { MiniData, MiniClient } from '@/components/mini/mini-types'

export function CobrosHoy({ data }: { data: MiniData }) {
  const { store, clients, orders, payments, bcvRate, reload } = data
  const [payTarget, setPayTarget] = useState<MiniClient | null>(null)
  const [posponerTarget, setPosponerTarget] = useState<MiniClient | null>(null)
  const [novedadTarget, setNovedadTarget] = useState<MiniClient | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const enriched = useMemo(() => {
    return clients.map((c) => {
      const cOrders = orders.filter((o) => o.client_id === c.id && !o.voided && o.state === 'entregado')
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
    const voidedOrder = latest.kind === 'orden' ? orders.find((o) => o.id === latest.id) : null
    if (!window.confirm(`¿Anular el último movimiento de ${c.name}?\n\n${latest.label}\n\nQuedará registrado en la auditoría (no se borra el historial).`)) return
    setBusyId(c.id); setError(null)
    const table = latest.kind === 'orden' ? 'mini_orders' : 'mini_payments'
    const { error: updErr } = await sb.from(table).update({ voided: true, voided_at: new Date().toISOString(), void_reason: 'Anulación manual desde /mini' }).eq('id', latest.id)
    if (updErr) { setError(updErr.message); setBusyId(null); return }
    if (voidedOrder && Array.isArray(voidedOrder.items)) {
      const restocked = await restockItems(sb, store.id, voidedOrder.items).catch(() => false)
      if (restocked) await sb.from('mini_activity').insert({ store_id: store.id, client_id: c.id, kind: 'inventory', summary: `Reposición automática por anulación de ${c.name}` })
    }
    await sb.from('mini_activity').insert({ store_id: store.id, client_id: c.id, kind: 'void', summary: `Anulada ${latest.label} de ${c.name}` })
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
              <button type="button" onClick={() => setPosponerTarget(client)} className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300" title="Posponer el cobro (+1/+3/+5/+7 días o fecha exacta)"><CalendarClock size={13} aria-hidden /> Posponer</button>
              <button type="button" onClick={() => setNovedadTarget(client)} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche/70 transition hover:border-amber-500/50 hover:text-amber-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-amber-300" title="Visita sin concretar: registra el motivo y avisa por WhatsApp"><NotebookPen size={13} aria-hidden /> Novedad</button>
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

      {posponerTarget && <PosponerCobroModal data={data} clientId={posponerTarget.id} onClose={() => setPosponerTarget(null)} onDone={async () => { setPosponerTarget(null); await reload() }} />}
      {novedadTarget && <NovedadModal data={data} clientId={novedadTarget.id} context="cobro" onClose={() => setNovedadTarget(null)} onDone={async () => { setNovedadTarget(null); await reload() }} />}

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
