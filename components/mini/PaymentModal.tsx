'use client'
// ── Registrar pago / abono (con etiqueta Bs. a tasa BCV) ─────────
// Compartido por Cobros de Hoy y la ficha del cliente (escáner QR).
import { useState } from 'react'
import { X, Loader2, AlertTriangle, BadgeCheck } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { fmtUsd, fmtBs } from '@/lib/mini/shared'
import type { MiniData, MiniClient } from '@/components/mini/mini-types'

export function PaymentModal({ data, client, saldo, onClose, onSaved }: { data: MiniData; client: MiniClient; saldo: number; onClose: () => void; onSaved: () => Promise<void> }) {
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
