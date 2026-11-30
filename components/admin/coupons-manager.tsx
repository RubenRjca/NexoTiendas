'use client'
// ── Cupones digitales por tienda (v4) ───────────────────────────
// Crear, pausar y reactivar cupones; muestra cupos y canjes en vivo.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ticket, Loader2, PauseCircle, PlayCircle, BadgePercent, Gift, Sparkles } from 'lucide-react'
import type { Store } from '@/types'
import { COUPON_TYPE_LABEL } from '@/types'
import type { CouponType } from '@/types'

interface CouponRow {
  id: string; storeSlug: string; type: CouponType; title: string; conditions: string | null
  percent: number | null; stockMode: 'unlimited' | 'limited'; stockTotal: number | null
  claimedCount: number; redeemedCount: number; active: boolean; expiresAt: string; createdAt: string
}

const TYPE_ICON: Record<CouponType, typeof BadgePercent> = {
  discount_percent: BadgePercent,
  free_product: Gift,
  free_service: Sparkles,
}

export function CouponsManager({ stores }: { stores: Store[] }) {
  const [coupons, setCoupons] = useState<CouponRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [form, setForm] = useState({
    storeSlug: '', type: 'discount_percent' as CouponType, title: '', conditions: '', percent: 15,
    stockMode: 'unlimited' as 'unlimited' | 'limited', stockTotal: 25,
    expiresInDays: 14,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/coupons', { cache: 'no-store' })
      const data = (await res.json()) as { ok: boolean; coupons?: CouponRow[] }
      if (data.ok) setCoupons(data.coupons ?? [])
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  const activeStores = useMemo(() => stores.filter((s) => (s.status ?? (s.active ? 'active' : 'suspended')) === 'active'), [stores])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(null); setNotice(null)
    const expiresAt = new Date(Date.now() + Number(form.expiresInDays) * 86_400_000).toISOString()
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeSlug: form.storeSlug, type: form.type, title: form.title.trim(),
          conditions: form.conditions.trim() || null,
          percent: form.type === 'discount_percent' ? form.percent : null,
          stockMode: form.stockMode, stockTotal: form.stockMode === 'limited' ? Number(form.stockTotal) : null,
          expiresAt,
        }),
      })
      const data = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> }
      if (!res.ok || !data.ok) {
        const firstField = data.fieldErrors ? Object.values(data.fieldErrors)[0] : null
        throw new Error(firstField ?? data.error ?? 'No se pudo crear el cupón.')
      }
      setNotice('Cupón creado. Ya es canjeable desde la ficha pública si la tienda está activa y vigente.')
      setForm((f) => ({ ...f, title: '', conditions: '' }))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (id: string, action: 'pause' | 'resume') => {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
      })
      if (res.ok) setCoupons((list) => list.map((c) => (c.id === id ? { ...c, active: action === 'resume' } : c)))
    } finally {
      setBusyId(null)
    }
  }

  const label = 'mb-1 block text-[10px] font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70'
  const now = Date.now()

  return (
    <section aria-labelledby="cupones-admin-title" className="card mt-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="cupones-admin-title" className="flex items-center gap-2 font-display text-base font-extrabold text-noche dark:text-white">
            <Ticket size={18} className="text-naranja dark:text-gold" aria-hidden /> Cupones por tienda
          </h2>
          <p className="mt-0.5 text-[11px] text-noche/55 dark:text-papel/55">Canjeables desde la ficha con código único. Cupo atómico en servidor; caducan solos.</p>
        </div>
        {loading && <Loader2 size={16} aria-hidden className="animate-spin text-noche/40 dark:text-papel/40" />}
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400">{error}</p>}
      {notice && <p role="status" className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">{notice}</p>}

      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="cpn-store" className={label}>Tienda</label>
          <select id="cpn-store" required value={form.storeSlug} onChange={(e) => setForm((f) => ({ ...f, storeSlug: e.target.value }))} className="input-base">
            <option value="">Selecciona…</option>
            {activeStores.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="cpn-type" className={label}>Tipo de beneficio</label>
          <select id="cpn-type" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as CouponType }))} className="input-base">
            {(Object.keys(COUPON_TYPE_LABEL) as CouponType[]).map((t) => <option key={t} value={t}>{COUPON_TYPE_LABEL[t]}</option>)}
          </select>
        </div>
        <div className="lg:col-span-2">
          <label htmlFor="cpn-title" className={label}>Título</label>
          <input id="cpn-title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={120} placeholder="15% en tu primera compra" className="input-base" />
        </div>
        <div className="lg:col-span-2">
          <label htmlFor="cpn-conditions" className={label}>Condiciones (opcional)</label>
          <input id="cpn-conditions" value={form.conditions} onChange={(e) => setForm((f) => ({ ...f, conditions: e.target.value }))} maxLength={280} placeholder="Bebida gratis por consumo mayor a $10" className="input-base" />
        </div>
        {form.type === 'discount_percent' && (
          <div>
            <label htmlFor="cpn-percent" className={label}>Descuento (%)</label>
            <input id="cpn-percent" type="number" min={1} max={90} value={form.percent} onChange={(e) => setForm((f) => ({ ...f, percent: Number(e.target.value) }))} className="input-base" />
          </div>
        )}
        <div>
          <label className={label} id="cpn-stock-label">Disponibilidad</label>
          <div role="radiogroup" aria-labelledby="cpn-stock-label" className="flex gap-2">
            {([['unlimited', 'Ilimitado'], ['limited', 'Limitado']] as const).map(([id, txt]) => (
              <button key={id} type="button" role="radio" aria-checked={form.stockMode === id} onClick={() => setForm((f) => ({ ...f, stockMode: id }))} className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition ${form.stockMode === id ? 'border-gold bg-gold/10 text-amber-800 ring-1 ring-gold dark:text-gold' : 'border-noche/15 text-noche/60 dark:border-white/15 dark:text-papel/60'}`}>
                {txt}
              </button>
            ))}
          </div>
        </div>
        {form.stockMode === 'limited' && (
          <div>
            <label htmlFor="cpn-stock" className={label}>Cupo total</label>
            <input id="cpn-stock" type="number" min={1} max={100000} value={form.stockTotal} onChange={(e) => setForm((f) => ({ ...f, stockTotal: Number(e.target.value) }))} className="input-base" />
          </div>
        )}
        <div>
          <label htmlFor="cpn-days" className={label}>Vence en (días)</label>
          <input id="cpn-days" type="number" min={1} max={365} value={form.expiresInDays} onChange={(e) => setForm((f) => ({ ...f, expiresInDays: Number(e.target.value) }))} className="input-base" />
        </div>
        <div className="flex items-end sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={busy} className="btn-gold !px-5 text-xs">{busy ? <Loader2 size={14} aria-hidden className="animate-spin" /> : <Ticket size={14} aria-hidden />} Crear cupón</button>
        </div>
      </form>

      {/* Listado */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[11px]">
          <thead className="text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">
            <tr><th className="py-2 pr-2">Tienda</th><th className="py-2 pr-2">Cupón</th><th className="py-2 pr-2">Cupos</th><th className="py-2 pr-2">Vigencia</th><th className="py-2 pr-2">Estado</th><th className="py-2 text-right">Acción</th></tr>
          </thead>
          <tbody className="divide-y divide-noche/10 dark:divide-white/10">
            {coupons.map((c) => {
              const expired = Date.parse(c.expiresAt) <= now
              const depleted = c.stockMode === 'limited' && c.claimedCount >= Number(c.stockTotal ?? 0)
              const live = c.active && !expired && !depleted
              const Icon = TYPE_ICON[c.type]
              return (
                <tr key={c.id} className={live ? undefined : 'opacity-55'}>
                  <td className="py-2 pr-2 font-semibold text-noche/80 dark:text-papel/80">{c.storeSlug}</td>
                  <td className="max-w-[220px] py-2 pr-2"><span className="inline-flex items-center gap-1.5 font-semibold text-noche dark:text-white"><Icon size={12} aria-hidden className="text-naranja dark:text-gold" />{c.title}</span></td>
                  <td className="py-2 pr-2 text-noche/75 dark:text-papel/75">{c.claimedCount} emitidos · {c.redeemedCount} canjeados{c.stockMode === 'limited' ? ` / ${c.stockTotal}` : ' · ilimitado'}</td>
                  <td className="py-2 pr-2 text-noche/75 dark:text-papel/75">{new Date(c.expiresAt).toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="py-2 pr-2">{live ? <span className="font-bold text-emerald-600 dark:text-emerald-400">Activo</span> : expired ? <span className="font-bold text-amber-600 dark:text-amber-400">Vencido</span> : depleted ? <span className="font-bold text-amber-600 dark:text-amber-400">Agotado</span> : <span className="font-bold text-noche/50 dark:text-papel/50">Pausado</span>}</td>
                  <td className="py-2 text-right">
                    <button type="button" disabled={busyId === c.id} onClick={() => toggle(c.id, live ? 'pause' : 'resume')} className="inline-flex items-center gap-1 rounded-lg border border-noche/15 px-2 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-noche/70 transition hover:border-gold hover:text-amber-800 disabled:opacity-50 dark:border-white/15 dark:text-papel/70 dark:hover:text-gold">
                      {busyId === c.id ? <Loader2 size={11} aria-hidden className="animate-spin" /> : live ? <PauseCircle size={12} aria-hidden /> : <PlayCircle size={12} aria-hidden />}
                      {live ? 'Pausar' : 'Reactivar'}
                    </button>
                  </td>
                </tr>
              )
            })}
            {coupons.length === 0 && !loading && (
              <tr><td colSpan={6} className="py-6 text-center text-noche/50 dark:text-papel/50">Aún no hay cupones. Crea el primero con el formulario de arriba.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
