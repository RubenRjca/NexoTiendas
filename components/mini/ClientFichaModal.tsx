'use client'
// ── Ficha exacta del cliente (tras escanear su QR o elegirlo) ────
// Primera línea: alerta si trae un pedido pendiente de entrega,
// con confirmación rápida de entrega (fiado o cobro inmediato).
import { useMemo, useState } from 'react'
import {
  X, MessageCircle, MapPin, QrCode, HandCoins, Truck, CheckCircle2, AlertTriangle, Loader2, Wallet, CalendarClock, AlarmClock,
} from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { clientBalance, accountState, ACCOUNT_LABEL, fmtUsd, fmtBs, waLink, fmtDate, fmtDateTime } from '@/lib/mini/shared'
import { confirmDelivery } from '@/components/mini/entrega'
import { decrementStock } from '@/components/mini/stock'
import { PosponerCobroModal } from '@/components/mini/PosponerCobroModal'
import { PaymentModal } from '@/components/mini/PaymentModal'
import { ClientQR } from '@/components/mini/ClientQR'
import type { MiniData } from '@/components/mini/mini-types'

export function ClientFichaModal({ data, clientId, onClose, onChanged, initialShowQR = false }: { data: MiniData; clientId: string; onClose: () => void; onChanged: () => Promise<void>; initialShowQR?: boolean }) {
  const { store, clients, orders, payments, bcvRate } = data
  const [showQR, setShowQR] = useState(initialShowQR)
  const [payOpen, setPayOpen] = useState(false)
  const [posponerOpen, setPosponerOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const client = clients.find((c) => c.id === clientId) ?? null
  const cOrders = useMemo(() => orders.filter((o) => o.client_id === clientId && !o.voided), [orders, clientId])
  const cPayments = useMemo(() => payments.filter((p) => p.client_id === clientId && !p.voided), [payments, clientId])
  const saldoEntregado = useMemo(() => clientBalance(cOrders.filter((o) => o.state === 'entregado'), cPayments), [cOrders, cPayments])
  const pendingOrder = useMemo(() => cOrders.find((o) => o.state === 'pendiente_entrega') ?? null, [cOrders])
  const state = accountState(saldoEntregado, cPayments.length)
  const history = useMemo(() => [
    ...cOrders.filter((o) => o.state === 'entregado').map((o) => ({ id: `o-${o.id}`, at: o.created_at, label: `Compra · ${o.items_summary}`, amount: Number(o.total_usd), sign: '+' as const })),
    ...cPayments.map((p) => ({ id: `p-${p.id}`, at: p.created_at, label: p.kind === 'completo' ? 'Pago completo' : `Abono${p.note ? ` · ${p.note}` : ''}`, amount: Number(p.amount_usd), sign: '−' as const })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 6), [cOrders, cPayments])

  if (!client) {
    return (
      <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
        <div className="rounded-2xl bg-white p-6 text-center dark:bg-noche-800">
          <p className="text-sm font-bold text-noche dark:text-white">Cliente no encontrado.</p>
          <button type="button" onClick={onClose} className="btn-gold mt-3">Cerrar</button>
        </div>
      </div>
    )
  }

  const doEntrega = async (collect: boolean) => {
    if (!pendingOrder) return
    const sb = getSupabaseBrowser(); if (!sb) return
    setBusy(true); setError(null)
    try {
      await confirmDelivery(sb, store.id, pendingOrder.id, client.name, Number(pendingOrder.total_usd))
      await decrementStock(sb, store.id, pendingOrder.items).catch(() => undefined)
      await onChanged()
      if (collect) setPayOpen(true)
      else setBusy(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo confirmar la entrega.')
      setBusy(false)
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Ficha de ${client.name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-papel dark:bg-noche-800">
        {/* ── PRIMERA LÍNEA: pedido pendiente de entrega ── */}
        {pendingOrder && (
          <div className="rounded-t-3xl border-b border-amber-400/40 bg-gradient-to-br from-amber-400/95 to-orange-500/95 px-5 py-4 text-noche">
            <p className="flex items-center gap-2 font-display text-[11px] font-extrabold uppercase tracking-[0.2em]"><Truck size={16} aria-hidden /> Pedido en ruta · pendiente de entrega</p>
            <p className="mt-1 text-[11px] font-semibold leading-snug">{pendingOrder.items_summary}</p>
            <p className="mt-1 font-display text-xl font-extrabold">{fmtUsd(Number(pendingOrder.total_usd))} <span className="text-[10px] font-bold opacity-70">{fmtBs(Number(pendingOrder.total_usd), bcvRate)}{pendingOrder.note ? ` · ${pendingOrder.note}` : ''}</span></p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" disabled={busy} onClick={() => void doEntrega(false)} className="flex items-center gap-1.5 rounded-xl bg-noche px-3 py-2 text-[11px] font-extrabold text-gold transition hover:opacity-90 disabled:opacity-60">{busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <CheckCircle2 size={13} aria-hidden />} Entregar (fiado)</button>
              <button type="button" disabled={busy} onClick={() => void doEntrega(true)} className="flex items-center gap-1.5 rounded-xl border border-noche/40 bg-white/60 px-3 py-2 text-[11px] font-extrabold text-noche transition hover:bg-white disabled:opacity-60">{busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <HandCoins size={13} aria-hidden />} Entregar y cobrar</button>
            </div>
          </div>
        )}

        <div className="p-5">
          {/* Encabezado de la ficha */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">Ficha del cliente · {client.code}</p>
              <h2 className="truncate font-display text-xl font-extrabold text-noche dark:text-white">{client.name}{client.alias ? <span className="font-semibold text-noche/50 dark:text-papel/50"> · “{client.alias}”</span> : null}</h2>
              {client.zone && <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-noche/60 dark:text-papel/60"><MapPin size={11} aria-hidden /> {client.zone}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar ficha" className="rounded-xl border border-noche/15 p-2 text-noche/60 dark:border-white/15 dark:text-papel/60"><X size={17} aria-hidden /></button>
          </div>

          {/* Saldo y estado */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-noche/10 bg-white px-4 py-3 dark:border-white/10 dark:bg-noche-700/60">
            <div>
              <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50"><Wallet size={10} aria-hidden /> Saldo fiado</p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-noche dark:text-white">{fmtUsd(saldoEntregado)}</p>
              <p className="text-[9px] font-semibold text-noche/50 dark:text-papel/50">{fmtBs(saldoEntregado, bcvRate)}</p>
            </div>
            <div className="text-right">
              <span className={`inline-block rounded-full border px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest ${state === 'al_dia' ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400' : state === 'abonado' ? 'border-amber-500/40 text-amber-600 dark:text-amber-400' : 'border-red-500/40 text-red-600 dark:text-red-400'}`}>{ACCOUNT_LABEL[state]}</span>
              <p className="mt-1 flex items-center justify-end gap-1 text-[9px] font-semibold text-noche/50 dark:text-papel/50"><CalendarClock size={10} aria-hidden /> {client.next_due ? `Cobro: ${fmtDate(client.next_due)}` : 'Sin fecha de cobro'}</p>
              {client.credit_limit_usd != null && <p className="text-[9px] font-semibold text-noche/45 dark:text-papel/45">Límite: {fmtUsd(Number(client.credit_limit_usd))}</p>}
            </div>
          </div>

          {client.address_ref && <p className="mt-2 rounded-xl border border-noche/10 bg-white px-3 py-2 text-[11px] font-semibold text-noche/70 dark:border-white/10 dark:bg-noche-700/60 dark:text-papel/75">🏠 {client.address_ref}</p>}
          {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

          {/* Acciones rápidas */}
          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {client.phone
              ? <a href={waLink(client.phone, `¡Hola ${client.alias || client.name}! 👋 Te saluda *${store.name}*.`)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-2 py-2.5 text-emerald-700 dark:text-emerald-300"><MessageCircle size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">WhatsApp</span></a>
              : <span className="flex flex-col items-center gap-1 rounded-2xl border border-noche/10 px-2 py-2.5 text-noche/30 dark:border-white/10 dark:text-papel/30"><MessageCircle size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">Sin tel.</span></span>}
            {client.gps_lat != null
              ? <a href={`https://www.google.com/maps?q=${client.gps_lat},${client.gps_lng}`} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl border border-sky-500/40 bg-sky-500/10 px-2 py-2.5 text-sky-700 dark:text-sky-300"><MapPin size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">Mapa</span></a>
              : <span className="flex flex-col items-center gap-1 rounded-2xl border border-noche/10 px-2 py-2.5 text-noche/30 dark:border-white/10 dark:text-papel/30"><MapPin size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">Sin GPS</span></span>}
            <button type="button" onClick={() => setShowQR((v) => !v)} aria-pressed={showQR} className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 transition ${showQR ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/15 text-noche dark:border-white/15 dark:text-papel'}`}><QrCode size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">Ver QR</span></button>
            <button type="button" onClick={() => setPayOpen(true)} className="flex flex-col items-center gap-1 rounded-2xl bg-noche px-2 py-2.5 text-gold dark:bg-gold dark:text-noche"><HandCoins size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">Cobrar</span></button>
            <button type="button" onClick={() => setPosponerOpen(true)} className="flex flex-col items-center gap-1 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-2 py-2.5 text-amber-700 dark:text-amber-300"><AlarmClock size={17} aria-hidden /><span className="text-[8px] font-bold uppercase tracking-widest">Posponer</span></button>
          </div>

          {/* QR del cliente */}
          {showQR && (
            <div className="mt-3 rounded-2xl border border-noche/10 bg-noche p-4 dark:border-white/10">
              <ClientQR slug={store.slug} code={client.code} size={150} />
              <p className="mt-2 text-center text-[9px] font-semibold text-papel/50">Si el cliente escanea este QR, abre su cuenta en la paginita con su saldo y pendientes.</p>
            </div>
          )}

          {/* Historial breve */}
          <div className="mt-4">
            <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-noche/55 dark:text-papel/55">Últimos movimientos</p>
            <ul className="mt-1 divide-y divide-noche/8 dark:divide-white/8">
              {history.length === 0 && <li className="py-3 text-center text-[10px] text-noche/45 dark:text-papel/45">Sin movimientos todavía.</li>}
              {history.map((h) => (
                <li key={h.id} className="flex items-baseline justify-between gap-2 py-1.5 text-[10px]">
                  <span className="min-w-0 truncate font-semibold text-noche/75 dark:text-papel/75">{h.label}<span className="text-noche/40 dark:text-papel/40"> · {fmtDateTime(h.at)}</span></span>
                  <span className={`shrink-0 font-display font-extrabold ${h.sign === '+' ? 'text-noche dark:text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>{h.sign}{fmtUsd(h.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {posponerOpen && <PosponerCobroModal data={data} clientId={client.id} onClose={() => setPosponerOpen(false)} onDone={async () => { setPosponerOpen(false); await onChanged() }} />}
      {payOpen && (
        <PaymentModal
          data={data}
          client={client}
          saldo={saldoEntregado /* tras onChanged ya incluye el pedido recién entregado */}
          onClose={() => setPayOpen(false)}
          onSaved={async () => { setPayOpen(false); setBusy(false); await onChanged() }}
        />
      )}
    </div>
  )
}
