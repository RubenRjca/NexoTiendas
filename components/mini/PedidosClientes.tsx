'use client'
// ── Pestaña "Pedidos de Clientes" (entrantes) ─────────────────────
// Lista las solicitudes hechas desde la paginita (u otros canales) con
// estados por_confirmar / pendiente_entrega / en_espera_stock. Acciones por tarjeta:
// ver QR (ficha), abrir GPS en mapa, escribir por WhatsApp,
// confirmar pedido, confirmar entrega (fiado o cobro inmediato).
import { useMemo, useState } from 'react'
import { Inbox, MapPin, MessageCircle, QrCode, Truck, CheckCircle2, Loader2, AlertTriangle, XCircle, BadgeCheck, HandCoins, NotebookPen, PackageOpen } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { clientBalance, fmtUsd, fmtBs, waLink, fmtDateTime } from '@/lib/mini/shared'
import { confirmOrder, confirmDelivery, cancelOrder } from '@/components/mini/entrega'
import { decrementStock, restockReservedItems } from '@/components/mini/stock'
import { NovedadModal } from '@/components/mini/NovedadModal'
import { ClientFichaModal } from '@/components/mini/ClientFichaModal'
import { PaymentModal } from '@/components/mini/PaymentModal'
import type { MiniData } from '@/components/mini/mini-types'

export function PedidosClientes({ data }: { data: MiniData }) {
  const { store, clients, orders, payments, bcvRate, reload } = data
  const [fichaClientId, setFichaClientId] = useState<string | null>(null)
  const [fichaShowQR, setFichaShowQR] = useState(false)
  const [cobraClientId, setCobraClientId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [novedad, setNovedad] = useState<{ clientId: string; orderId: string } | null>(null)

  const incoming = useMemo(() => orders
    .filter((o) => !o.voided && (o.state === 'por_confirmar' || o.state === 'pendiente_entrega' || o.state === 'en_espera_stock'))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [orders])

  const cobraTarget = cobraClientId ? clients.find((c) => c.id === cobraClientId) ?? null : null
  const cobraSaldo = cobraClientId
    ? clientBalance(orders.filter((o) => o.client_id === cobraClientId && !o.voided && o.state === 'entregado'), payments.filter((p) => p.client_id === cobraClientId && !p.voided))
    : 0

  const act = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id); setError(null)
    try { await fn() } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo completar la acción.') }
    setBusyId(null)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-noche/10 bg-white px-4 py-3 dark:border-white/10 dark:bg-noche-800">
        <div>
          <h2 className="font-display text-sm font-extrabold text-noche dark:text-white">Pedidos de clientes</h2>
          <p className="text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{incoming.length} {incoming.length === 1 ? 'pedido en curso' : 'pedidos en curso'}</p>
        </div>
        <Inbox size={24} className="text-naranja dark:text-gold" aria-hidden />
      </div>

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

      {incoming.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-noche/15 px-5 py-8 text-center dark:border-white/15">
          <Inbox size={34} className="mx-auto text-noche/30 dark:text-papel/30" aria-hidden />
          <p className="mt-2 font-display text-sm font-extrabold text-noche dark:text-white">Sin pedidos en curso</p>
          <p className="mt-1 text-[11px] leading-snug text-noche/55 dark:text-papel/55">Cuando un cliente envíe un pedido desde tu paginita, aparecerá aquí para confirmarlo y despacharlo.</p>
        </div>
      ) : (
        <ul className="space-y-2">{incoming.map((o) => {
          const client = clients.find((c) => c.id === o.client_id)
          const busy = busyId === o.id
          const items = Array.isArray(o.items) ? o.items : []
          return (
            <li key={o.id} className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-extrabold text-noche dark:text-white">{client?.name ?? 'Cliente'}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest ${o.state === 'por_confirmar' ? 'border-violet-400/50 bg-violet-500/10 text-violet-600 dark:text-violet-300' : o.state === 'en_espera_stock' ? 'border-sky-400/50 bg-sky-500/10 text-sky-600 dark:text-sky-300' : 'border-amber-400/50 bg-amber-500/10 text-amber-600 dark:text-amber-300'}`}>{o.state === 'por_confirmar' ? 'Por confirmar' : o.state === 'en_espera_stock' ? 'En espera de stock' : 'Pendiente de entrega'}</span>
                    {o.origin === 'cliente' && <span className="rounded-full border border-sky-400/40 bg-sky-500/10 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-sky-600 dark:text-sky-300">Web</span>}
                  </p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{client?.code ?? '—'}{client?.zone ? ` · ${client.zone}` : ''} · {fmtDateTime(o.created_at)}</p>
                </div>
                <p className="shrink-0 font-display text-lg font-extrabold text-noche dark:text-white">{fmtUsd(Number(o.total_usd))}<span className="block text-right text-[9px] font-semibold text-noche/50 dark:text-papel/50">{fmtBs(Number(o.total_usd), bcvRate)}</span></p>
              </div>

              <ul className="mt-2 rounded-xl border border-noche/8 bg-noche/[0.03] px-3 py-2 text-[11px] font-semibold text-noche/80 dark:border-white/8 dark:bg-white/5 dark:text-papel/80">
                {items.slice(0, 6).map((i, idx) => <li key={idx}>• {i.qty}× {i.name}</li>)}
                {items.length > 6 && <li className="text-noche/45 dark:text-papel/45">… y {items.length - 6} más</li>}
                {o.note && <li className="mt-1 border-t border-noche/10 pt-1 text-[10px] italic text-noche/60 dark:border-white/10 dark:text-papel/60">📝 {o.note}</li>}
              </ul>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={() => { setFichaClientId(o.client_id); setFichaShowQR(true) }} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-2.5 py-2 text-[10px] font-bold text-noche dark:border-white/15 dark:text-papel" title="Abrir ficha con el QR del cliente"><QrCode size={13} aria-hidden /> Ver QR</button>
                {client?.gps_lat != null && <a href={`https://www.google.com/maps?q=${client.gps_lat},${client.gps_lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-2.5 py-2 text-[10px] font-bold text-sky-700 dark:text-sky-300"><MapPin size={13} aria-hidden /> GPS</a>}
                {client?.phone && <a href={waLink(client.phone, o.state === 'por_confirmar' ? `¡Hola ${client.alias || client.name}! 👋 Recibí tu pedido y lo confirmo. Voy en ruta por tu zona 🚚 — *${store.name}*` : o.state === 'en_espera_stock' ? `¡Hola ${client.alias || client.name}! 👋 Recibí tu encargo 📦. Queda apartado para la próxima reposición; te confirmo cuando llegue el producto. — *${store.name}*` : `¡Hola ${client.alias || client.name}! 👋 Voy en camino con tu pedido 🚚 — *${store.name}*`)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-2 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"><MessageCircle size={13} aria-hidden /> WhatsApp</a>}

                {o.state === 'en_espera_stock' ? (
                  <>
                    <p className="flex w-full items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/5 px-3 py-2 text-[9px] font-semibold leading-snug text-sky-700 dark:text-sky-300"><PackageOpen size={13} className="shrink-0" aria-hidden /> Encargo comprometido: se asigna automáticamente a tu pedido cuando repongas stock en la pestaña <b>Stock / Ruta</b> (por orden de llegada).</p>
                    <button type="button" disabled={busy} onClick={() => { if (window.confirm('¿Cancelar este encargo? Quedará registrado en la auditoría.')) void act(o.id, async () => { const sb = getSupabaseBrowser(); if (!sb) return; await cancelOrder(sb, store.id, o.id, client?.name ?? 'cliente', 'Encargo cancelado por el vendedor'); await restockReservedItems(sb, store.id, o.items).catch(() => false); await reload() }) }} aria-label="Cancelar encargo" className="rounded-xl border border-red-500/30 p-2 text-red-500"><XCircle size={15} aria-hidden /></button>
                  </>
                ) : o.state === 'por_confirmar' ? (
                  <>
                    <button type="button" disabled={busy} onClick={() => void act(o.id, async () => { const sb = getSupabaseBrowser(); if (!sb) return; await confirmOrder(sb, store.id, o.id, client?.name ?? 'cliente', Number(o.total_usd)); await reload() })} className="flex items-center gap-1.5 rounded-xl bg-noche px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-gold transition hover:opacity-90 disabled:opacity-60 dark:bg-gold dark:text-noche">{busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <BadgeCheck size={13} aria-hidden />} Confirmar pedido</button>
                    <button type="button" disabled={busy} onClick={() => { if (window.confirm('¿Cancelar este pedido? Quedará registrado en la auditoría.')) void act(o.id, async () => { const sb = getSupabaseBrowser(); if (!sb) return; await cancelOrder(sb, store.id, o.id, client?.name ?? 'cliente', 'Cancelado por el vendedor'); await restockReservedItems(sb, store.id, o.items).catch(() => false); await reload() }) }} aria-label="Cancelar pedido" className="rounded-xl border border-red-500/30 p-2 text-red-500"><XCircle size={15} aria-hidden /></button>
                  </>
                ) : (
                  <>
                    <button type="button" disabled={busy} onClick={() => void act(o.id, async () => { const sb = getSupabaseBrowser(); if (!sb) return; await confirmDelivery(sb, store.id, o.id, client?.name ?? 'cliente', Number(o.total_usd)); await decrementStock(sb, store.id, o.items).catch(() => undefined); await reload() })} className="flex items-center gap-1.5 rounded-xl bg-noche px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-gold transition hover:opacity-90 disabled:opacity-60 dark:bg-gold dark:text-noche">{busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Truck size={13} aria-hidden />} Entregar (fiado)</button>
                    <button type="button" disabled={busy} onClick={() => void act(o.id, async () => { const sb = getSupabaseBrowser(); if (!sb) return; await confirmDelivery(sb, store.id, o.id, client?.name ?? 'cliente', Number(o.total_usd)); await decrementStock(sb, store.id, o.items).catch(() => undefined); await reload(); setCobraClientId(o.client_id) })} className="flex items-center gap-1.5 rounded-xl border border-gold/50 px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-naranja transition hover:bg-gold/10 disabled:opacity-60 dark:text-gold">{busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <HandCoins size={13} aria-hidden />} Entregar y cobrar</button>
                    <button type="button" onClick={() => setNovedad({ clientId: o.client_id, orderId: o.id })} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[10px] font-bold text-noche/70 transition hover:border-amber-500/50 hover:text-amber-700 dark:border-white/15 dark:text-papel/70 dark:hover:text-amber-300" title="Visita sin concretar: registra el motivo y avisa por WhatsApp"><NotebookPen size={13} aria-hidden /> Novedad</button>
                  </>
                )}
              </div>
            </li>
          )
        })}</ul>
      )}

      {novedad && <NovedadModal data={data} clientId={novedad.clientId} context="entrega" orderId={novedad.orderId} onClose={() => setNovedad(null)} onDone={async () => { setNovedad(null); await reload() }} />}
      {fichaClientId && (
        <ClientFichaModal
          data={data}
          clientId={fichaClientId}
          initialShowQR={fichaShowQR}
          onClose={() => setFichaClientId(null)}
          onChanged={async () => { await reload() }}
        />
      )}
      {cobraTarget && (
        <PaymentModal
          data={data}
          client={cobraTarget}
          saldo={cobraSaldo}
          onClose={() => setCobraClientId(null)}
          onSaved={async () => { setCobraClientId(null); await reload() }}
        />
      )}
    </div>
  )
}
