'use client'
// ── Publicar y administrar anuncios (promociones / sorteos) ─────
// Al publicar, cada seguidor de la tienda recibe una notificación
// automática (campanita) y, si hay VAPID configurado, un Web Push.
import { useCallback, useEffect, useState } from 'react'
import { Gift, Tag, Trash2, Loader2, Send, AlertCircle, Megaphone } from 'lucide-react'
import type { Store } from '@/types'

interface AnnouncementRow {
  id: string; store_slug: string; type: 'promo' | 'prize'
  title: string; description: string; image_url: string | null
  published_at: string; expires_at: string
}

const VIGENCIA = [
  { days: 3, label: '3 días' },
  { days: 7, label: '7 días' },
  { days: 15, label: '15 días' },
  { days: 30, label: '30 días' },
]

export function AnnouncementsManager({ stores }: { stores: Store[] }) {
  const [rows, setRows] = useState<AnnouncementRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [form, setForm] = useState({ storeSlug: '', type: 'promo' as 'promo' | 'prize', title: '', description: '', imageUrl: '', days: 7 })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/announcements', { cache: 'no-store' })
      const data = await res.json() as { ok: boolean; announcements?: AnnouncementRow[] }
      if (data.ok) setRows(data.announcements ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(null); setNotice(null)
    const expiresAt = new Date(Date.now() + form.days * 86_400_000).toISOString()
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeSlug: form.storeSlug, type: form.type, title: form.title, description: form.description, imageUrl: form.imageUrl.trim() || null, expiresAt }),
      })
      const data = await res.json() as { ok: boolean; error?: string; notified?: number; fieldErrors?: Record<string, string> }
      if (!res.ok || !data.ok) {
        const firstField = data.fieldErrors ? Object.values(data.fieldErrors)[0] : null
        throw new Error(firstField ?? data.error ?? 'No se pudo publicar.')
      }
      setNotice(`Anuncio publicado${data.notified ? ` · ${data.notified} seguidor(es) notificado(s)` : ''}.`)
      setForm((f) => ({ ...f, title: '', description: '', imageUrl: '' }))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    if (!window.confirm('¿Retirar este anuncio? Los seguidores dejarán de verlo.')) return
    const res = await fetch(`/api/admin/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (res.ok) setRows((list) => list.filter((r) => r.id !== id))
  }

  const activeStores = stores.filter((s) => s.active)
  const label = 'mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70'

  return (
    <section className="mt-8" aria-label="Anuncios y promociones">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-noche dark:text-white"><Megaphone size={19} className="text-naranja dark:text-gold" aria-hidden /> Anuncios · Ofertas y Premios</h2>
      <p className="mt-0.5 text-[11px] font-semibold text-noche/55 dark:text-papel/55">Al publicar, todos los seguidores de la tienda reciben una notificación automática.</p>

      <form onSubmit={submit} className="card mt-3 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="an-store" className={label}>Tienda *</label>
          <select id="an-store" required value={form.storeSlug} onChange={(e) => setForm((f) => ({ ...f, storeSlug: e.target.value }))} className="input-base">
            <option value="">Selecciona…</option>
            {activeStores.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="an-type" className={label}>Tipo *</label>
          <select id="an-type" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as 'promo' | 'prize' }))} className="input-base">
            <option value="promo">Promoción / Descuento</option>
            <option value="prize">Dinámica / Sorteo de Premios</option>
          </select>
        </div>
        <div>
          <label htmlFor="an-days" className={label}>Vigencia *</label>
          <select id="an-days" value={form.days} onChange={(e) => setForm((f) => ({ ...f, days: Number(e.target.value) }))} className="input-base">
            {VIGENCIA.map((v) => <option key={v.days} value={v.days}>{v.label}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="an-img" className={label}>Imagen (URL, opcional)</label>
          <input id="an-img" type="url" inputMode="url" value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} placeholder="https://…" maxLength={400} className="input-base" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="an-title" className={label}>Título *</label>
          <input id="an-title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={120} placeholder="Ej.: 2x1 en arepas este fin de semana" className="input-base" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="an-desc" className={label}>Descripción *</label>
          <input id="an-desc" required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={500} placeholder="Condiciones, alcance y cómo participar…" className="input-base" />
        </div>
        {error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 sm:col-span-2 lg:col-span-4"><AlertCircle size={14} aria-hidden />{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 sm:col-span-2 lg:col-span-4">{notice}</p>}
        <div className="sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={busy} className="btn-gold" aria-busy={busy}>{busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Send size={17} aria-hidden />} Publicar anuncio y notificar seguidores</button>
        </div>
      </form>

      <div className="mt-3 overflow-hidden rounded-2xl border border-noche/10 dark:border-white/10">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-noche text-[9px] font-bold uppercase tracking-widest text-gold dark:bg-noche-800">
            <tr><th className="px-4 py-2.5">Anuncio</th><th className="px-4 py-2.5">Tienda</th><th className="px-4 py-2.5">Tipo</th><th className="px-4 py-2.5">Vence</th><th className="px-4 py-2.5 text-right">Acciones</th></tr>
          </thead>
          <tbody className="divide-y divide-noche/10 bg-white dark:divide-white/10 dark:bg-noche-700/60">
            {loading && <tr><td colSpan={5} className="px-4 py-6 text-center text-noche/55 dark:text-papel/55"><Loader2 size={18} className="mx-auto animate-spin" aria-label="Cargando" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-noche/55 dark:text-papel/55">Aún no hay anuncios. Publica la primera promoción o sorteo.</td></tr>}
            {rows.map((r) => {
              const expired = Date.parse(r.expires_at) <= Date.now()
              return (
                <tr key={r.id} className={expired ? 'opacity-55' : undefined}>
                  <td className="max-w-[240px] truncate px-4 py-2.5 font-bold text-noche dark:text-white" title={r.title}>{r.title}</td>
                  <td className="px-4 py-2.5 text-noche/75 dark:text-papel/75">{r.store_slug}</td>
                  <td className="px-4 py-2.5">{r.type === 'prize' ? <span className="inline-flex items-center gap-1 font-bold text-violet-600 dark:text-violet-300"><Gift size={12} aria-hidden />Premio</span> : <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400"><Tag size={12} aria-hidden />Promo</span>}</td>
                  <td className="px-4 py-2.5 text-noche/75 dark:text-papel/75">{new Date(r.expires_at).toLocaleDateString('es-VE')}{expired ? ' · vencido' : ''}</td>
                  <td className="px-4 py-2.5 text-right"><button type="button" onClick={() => remove(r.id)} aria-label="Retirar anuncio" className="rounded-lg p-2 text-noche/60 transition hover:bg-red-500/10 hover:text-red-500 dark:text-papel/60"><Trash2 size={16} aria-hidden /></button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
