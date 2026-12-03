'use client'
// ── Registrar novedad (visita sin concretar) ──────────────────────
// Motivos predefinidos y limpios (nunca datos personales del cliente).
// Guarda auditoría (mini_activity kind 'novedad'), ofrece aviso cordial
// por WhatsApp y reprograma la FECHA directamente (cobro → next_due del
// cliente; entrega → due_date de la orden).
import { useState } from 'react'
import { NotebookPen, X, Loader2, AlertTriangle, CheckCircle2, MessageCircle, CalendarClock } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { addDaysISO, todayISO, waLink, fmtDate, fmtUsd } from '@/lib/mini/shared'
import type { MiniData } from '@/components/mini/mini-types'

const MOTIVOS = [
  { id: 'ausente', label: 'Cliente ausente en domicilio' },
  { id: 'sin_respuesta', label: 'Sin respuesta en el punto de contacto' },
  { id: 'reprogramado_cliente', label: 'Reprogramado a solicitud del cliente' },
  { id: 'inconveniente_ruta', label: 'Inconveniente operativo / ruta' },
  { id: 'otro', label: 'Otro motivo' },
] as const

const SHORTCUTS = [1, 3, 7] as const

export function NovedadModal({ data, clientId, context, orderId, onClose, onDone }: {
  data: MiniData
  clientId: string
  context: 'cobro' | 'entrega'
  orderId?: string
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const { store, clients, orders, reload } = data
  const client = clients.find((c) => c.id === clientId) ?? null
  const order = orderId ? orders.find((o) => o.id === orderId) ?? null : null
  const [motivo, setMotivo] = useState<(typeof MOTIVOS)[number]['id'] | null>(null)
  const [detalle, setDetalle] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ motivoLabel: string; detalle: string } | null>(null)
  const [newDate, setNewDate] = useState(() => addDaysISO(todayISO(), 3))

  if (!client) return null

  const motivoLabel = MOTIVOS.find((m) => m.id === motivo)?.label ?? ''
  const needsDetalle = motivo === 'otro'
  const detalleClean = detalle.trim().slice(0, 140)
  const canSave = motivo != null && (!needsDetalle || detalleClean.length >= 3) && !saving

  const save = async () => {
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true); setError(null)
    const summary = `Novedad ${context === 'cobro' ? 'de cobro' : 'de entrega'} · ${client.name}: ${motivoLabel}${detalleClean ? ` — ${detalleClean}` : ''}`
    const { error: insErr } = await sb.from('mini_activity').insert({ store_id: store.id, client_id: client.id, kind: 'novedad', summary })
    if (insErr) { setError(insErr.message); setSaving(false); return }
    setSaved({ motivoLabel, detalle: detalleClean })
    setSaving(false)
    await reload()
  }

  const reprogram = async () => {
    if (!newDate || newDate < todayISO()) { setError('La nueva fecha no puede ser anterior a hoy.'); return }
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true); setError(null)
    if (context === 'cobro') {
      const { error: updErr } = await sb.from('mini_clients').update({ next_due: newDate }).eq('id', client.id)
      if (updErr) { setError(updErr.message); setSaving(false); return }
      await sb.from('mini_activity').insert({ store_id: store.id, client_id: client.id, kind: 'prorroga', summary: `Prórroga por novedad · ${client.name}: cobro movido a ${fmtDate(newDate)}` })
    } else {
      if (!order) { setError('No se encontró la orden a reprogramar.'); setSaving(false); return }
      const { error: updErr } = await sb.from('mini_orders').update({ due_date: newDate }).eq('id', order.id)
      if (updErr) { setError(updErr.message); setSaving(false); return }
      await sb.from('mini_activity').insert({ store_id: store.id, client_id: client.id, kind: 'novedad', summary: `Entrega reprogramada · ${client.name}: nueva fecha ${fmtDate(newDate)}${order ? ` · orden de ${fmtUsd(Number(order.total_usd))}` : ''}` })
    }
    setSaving(false)
    await reload()
    await onDone()
  }

  const waText = saved
    ? context === 'cobro'
      ? `¡Hola ${client.alias || client.name}! 👋 Te saluda *${store.name}*. Hoy pasé por tu zona y no pude concretar el cobro (${saved.motivoLabel.toLowerCase()}). Cuando puedas, escríbeme y coordinamos la visita 📅 — *${store.name}*`
      : `¡Hola ${client.alias || client.name}! 👋 Te saluda *${store.name}*. Hoy pasé por tu zona y no pude concretar la entrega (${saved.motivoLabel.toLowerCase()}). Te confirmo la nueva visita en cuanto quede acordada 📅 — *${store.name}*`
    : ''

  return (
    <div role="dialog" aria-modal="true" aria-label={`Registrar novedad de ${client.name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-noche/10 bg-white p-5 dark:border-white/10 dark:bg-noche-800">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">Visita sin concretar</p>
            <h3 className="font-display text-lg font-extrabold text-noche dark:text-white">{client.name}</h3>
            <p className="text-[9px] font-semibold uppercase tracking-widest text-noche/45 dark:text-papel/45">{context === 'cobro' ? 'Cobro pendiente' : order ? `Entrega · ${fmtUsd(Number(order.total_usd))}` : 'Entrega pendiente'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-xl border border-noche/15 p-2 text-noche/60 dark:border-white/15 dark:text-papel/60"><X size={17} aria-hidden /></button>
        </div>

        {!saved ? (
          <>
            <fieldset className="mt-3">
              <legend className="text-[10px] font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">Motivo</legend>
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Motivo de la novedad">
                {MOTIVOS.map((m) => (
                  <button key={m.id} type="button" role="radio" aria-checked={motivo === m.id} onClick={() => setMotivo(m.id)} className={`rounded-xl border px-2.5 py-2 text-left text-[10px] font-bold leading-snug transition ${motivo === m.id ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/12 text-noche/65 hover:border-gold/50 dark:border-white/12 dark:text-papel/65'}`}>{m.label}</button>
                ))}
              </div>
            </fieldset>
            {needsDetalle && (
              <input value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={140} autoFocus placeholder="Describe el motivo (máx. 140 caracteres)" aria-label="Otro motivo" className="input-base mt-2" />
            )}
            {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
            <button type="button" onClick={() => void save()} disabled={!canSave} className="btn-gold mt-3 w-full !py-3.5" aria-busy={saving}>
              {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <CheckCircle2 size={17} aria-hidden />} Registrar novedad
            </button>
          </>
        ) : (
          <div className="mt-4 space-y-3">
            <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden /> Novedad registrada: {saved.motivoLabel}{saved.detalle ? ` — ${saved.detalle}` : ''}.</p>

            {client.phone && (
              <a href={waLink(client.phone, waText)} target="_blank" rel="noreferrer" className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"><MessageCircle size={15} aria-hidden /> Notificar al cliente por WhatsApp</a>
            )}

            <div className="rounded-2xl border border-noche/10 bg-noche/[0.03] p-3 dark:border-white/10 dark:bg-white/5">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-noche/60 dark:text-papel/60"><CalendarClock size={12} aria-hidden /> Reprogramar {context === 'cobro' ? 'el cobro' : 'la entrega'}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SHORTCUTS.map((d) => (
                  <button key={d} type="button" onClick={() => setNewDate(addDaysISO(todayISO(), d))} className={`rounded-lg border px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-widest transition ${newDate === addDaysISO(todayISO(), d) ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/12 text-noche/60 dark:border-white/12 dark:text-papel/60'}`}>+{d} día{d > 1 ? 's' : ''}</button>
                ))}
                <input type="date" min={todayISO()} value={newDate} onChange={(e) => setNewDate(e.target.value)} aria-label="Fecha exacta" className="h-9 rounded-lg border border-noche/15 bg-transparent px-2 text-[11px] font-bold text-noche outline-none dark:border-white/15 dark:text-white" />
              </div>
              {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
              <button type="button" onClick={() => void reprogram()} disabled={saving} className="btn-gold mt-2 w-full !py-3 text-[11px]" aria-busy={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <CalendarClock size={15} aria-hidden />} Reprogramar a {fmtDate(newDate)}
              </button>
            </div>

            <button type="button" onClick={() => void onDone()} className="w-full rounded-xl border border-noche/15 px-4 py-3 text-[11px] font-bold text-noche/70 transition hover:text-noche dark:border-white/15 dark:text-papel/70 dark:hover:text-white">Listo, cerrar</button>
          </div>
        )}
      </div>
    </div>
  )
}
