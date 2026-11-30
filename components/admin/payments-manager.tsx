'use client'
// ── Pagos de planes: validación y activación (v4) ───────────────
// Aprobar un envío con tienda enlazada actualiza el plan de la tienda al
// instante. Los confirmados por NOWPayments llegan ya como 'confirmed'.
import { useCallback, useEffect, useState } from 'react'
import { Banknote, Loader2, Check, X, Bitcoin, ExternalLink } from 'lucide-react'
import { PLANS } from '@/lib/constants'
import { PAYMENT_METHOD_LABEL } from '@/types'
import type { PaymentMethod, PaymentSubmissionStatus } from '@/types'

interface PaymentRow {
  id: string; storeSlug: string | null; businessName: string | null
  plan: 'basico' | 'destacado' | 'vip'; amountUsd: number
  method: PaymentMethod; reference: string; payerContact: string | null; note: string | null
  status: PaymentSubmissionStatus; createdAt: string; reviewedAt: string | null
}

type Filter = 'pending_review' | 'approved' | 'confirmed' | 'rejected' | 'all'

export function PaymentsManager() {
  const [rows, setRows] = useState<PaymentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('pending_review')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/payments${filter === 'all' ? '' : `?status=${filter}`}`, { cache: 'no-store' })
      const data = (await res.json()) as { ok: boolean; payments?: PaymentRow[] }
      if (data.ok) setRows(data.payments ?? [])
    } finally {
      setLoading(false)
    }
  }, [filter])
  useEffect(() => { void load() }, [load])

  const act = async (id: string, action: 'approve' | 'reject') => {
    if (action === 'approve' && !window.confirm('¿Confirmas que recibiste y validaste este pago? Se activará el plan indicado.')) return
    setBusyId(id); setError(null)
    try {
      const res = await fetch(`/api/admin/payments/${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!res.ok || !data?.ok) throw new Error(data?.error ?? 'No se pudo actualizar.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setBusyId(null)
    }
  }

  const tab = (id: Filter, label: string) => (
    <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className={`rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide transition ${filter === id ? 'border-gold bg-gold/15 text-amber-800 ring-1 ring-gold dark:text-gold' : 'border-noche/15 text-noche/60 hover:border-gold dark:border-white/15 dark:text-papel/60'}`}>{label}</button>
  )

  return (
    <section aria-labelledby="pagos-admin-title" className="card mt-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="pagos-admin-title" className="flex items-center gap-2 font-display text-base font-extrabold text-noche dark:text-white">
            <Banknote size={18} className="text-naranja dark:text-gold" aria-hidden /> Pagos de planes (USD / cripto)
          </h2>
          <p className="mt-0.5 text-[11px] text-noche/55 dark:text-papel/55">Valida comprobantes y activa planes. Los pagos NOWPayments confirmados llegan solos.</p>
        </div>
        {loading && <Loader2 size={16} aria-hidden className="animate-spin text-noche/40 dark:text-papel/40" />}
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar pagos por estado">
        {tab('pending_review', 'Por validar')}{tab('approved', 'Aprobados')}{tab('confirmed', 'Cripto confirmada')}{tab('rejected', 'Rechazados')}{tab('all', 'Todos')}
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400">{error}</p>}

      <ul className="mt-3 divide-y divide-noche/10 dark:divide-white/10">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 py-3 text-[11px] sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-display text-[12px] font-extrabold text-noche dark:text-white">
                {p.method === 'nowpayments' ? <Bitcoin size={13} className="text-amber-500" aria-hidden /> : <Banknote size={13} className="text-naranja dark:text-gold" aria-hidden />}
                Plan {PLANS[p.plan].label} · <span className="text-naranja dark:text-gold">${p.amountUsd} USD</span>
                <span className="font-sans text-[9px] font-bold uppercase tracking-wide text-noche/50 dark:text-papel/50">{PAYMENT_METHOD_LABEL[p.method]}</span>
              </p>
              <p className="mt-0.5 text-noche/75 dark:text-papel/75">
                {p.storeSlug ? <>Tienda: <strong>{p.storeSlug}</strong></> : <>Negocio nuevo: <strong>{p.businessName}</strong></>}
                {' · '}Ref. <code className="rounded bg-noche/10 px-1 py-0.5 font-mono text-[10px] dark:bg-white/10">{p.reference}</code>
              </p>
              <p className="mt-0.5 text-[10px] text-noche/55 dark:text-papel/55">
                {new Date(p.createdAt).toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                {p.payerContact && <> · {p.payerContact}</>}
                {p.note && <> · {p.note}</>}
              </p>
            </div>
            {p.status === 'pending_review' ? (
              <div className="flex shrink-0 items-center gap-1.5">
                {busyId === p.id && <Loader2 size={14} aria-hidden className="animate-spin" />}
                <button type="button" disabled={busyId === p.id} onClick={() => act(p.id, 'approve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wide text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check size={12} aria-hidden /> Validar y activar</button>
                <button type="button" disabled={busyId === p.id} onClick={() => act(p.id, 'reject')} className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wide text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"><X size={12} aria-hidden /> Rechazar</button>
              </div>
            ) : (
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide ${p.status === 'confirmed' ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300' : p.status === 'approved' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/10 text-red-700 dark:text-red-400'}`}>
                {p.status === 'confirmed' ? 'Cripto confirmada' : p.status === 'approved' ? 'Aprobado' : 'Rechazado'}
              </span>
            )}
          </li>
        ))}
        {rows.length === 0 && !loading && (
          <li className="py-6 text-center text-noche/50 dark:text-papel/50">Sin envíos en esta vista.</li>
        )}
      </ul>
      <p className="mt-2 flex items-center gap-1.5 text-[10px] text-noche/45 dark:text-papel/45"><ExternalLink size={11} aria-hidden /> La activación del plan se refleja al instante en la visibilidad de la tienda y sus límites de fotos.</p>
    </section>
  )
}
