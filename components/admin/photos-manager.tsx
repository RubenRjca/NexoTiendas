'use client'
// ── Fotos destacadas del negocio (límite estricto por plan) ──────
// Básico 2 · Destacado 5 · VIP 12 — aplicado en el servidor y en BD.
import { useCallback, useEffect, useState } from 'react'
import { Camera, Loader2, Plus, Trash2, AlertCircle } from 'lucide-react'
import { PLAN_PHOTO_LIMIT } from '@/lib/constants'
import type { Plan } from '@/types'

interface PhotoRow { id: string; url: string; alt: string; sort_order: number }

export function PhotosManager({ storeId, plan }: { storeId: string; plan: Plan }) {
  const limit = PLAN_PHOTO_LIMIT[plan]
  const [photos, setPhotos] = useState<PhotoRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [url, setUrl] = useState('')
  const [alt, setAlt] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const res = await fetch(`/api/admin/stores/${encodeURIComponent(storeId)}/photos`, { cache: 'no-store' })
      const data = await res.json() as { ok: boolean; photos?: PhotoRow[]; error?: string }
      if (data.ok) setPhotos(data.photos ?? [])
      else setError(data.error ?? 'No se pudieron cargar las fotos.')
    } finally {
      setLoading(false)
    }
  }, [storeId])

  useEffect(() => { void load() }, [load])

  const full = photos.length >= limit

  const add = async () => {
    if (busy || !url.trim() || full) return
    setBusy(true); setError(null)
    try {
      const res = await fetch(`/api/admin/stores/${encodeURIComponent(storeId)}/photos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), alt: alt.trim() }),
      })
      const data = await res.json() as { ok: boolean; photo?: PhotoRow; error?: string }
      if (!res.ok || !data.ok || !data.photo) throw new Error(data.error ?? 'No se pudo añadir la foto.')
      setPhotos((list) => [...list, data.photo!])
      setUrl(''); setAlt('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo añadir la foto.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (photoId: string) => {
    setBusy(true); setError(null)
    try {
      const res = await fetch(`/api/admin/stores/${encodeURIComponent(storeId)}/photos`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId }),
      })
      if (res.ok) setPhotos((list) => list.filter((p) => p.id !== photoId))
      else {
        const data = await res.json() as { error?: string }
        setError(data.error ?? 'No se pudo eliminar.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className="sm:col-span-2 rounded-2xl border border-noche/10 p-4 dark:border-white/10">
      <legend className="flex items-center gap-2 px-2 font-display text-[10px] font-bold uppercase tracking-widest text-noche/60 dark:text-papel/60">
        <Camera size={13} aria-hidden /> Galería · {photos.length}/{limit} fotos (Plan {plan})
      </legend>

      {loading ? (
        <Loader2 size={18} className="mx-auto my-4 animate-spin text-noche/50 dark:text-papel/50" aria-label="Cargando fotos" />
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <figure key={p.id} className="relative overflow-hidden rounded-xl border border-noche/10 dark:border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.alt || 'Foto del negocio'} className="h-20 w-full object-cover" loading="lazy" />
              <button type="button" onClick={() => remove(p.id)} disabled={busy} aria-label="Eliminar foto" className="absolute right-1 top-1 rounded-lg bg-black/70 p-1.5 text-white/85 transition hover:text-white">
                <Trash2 size={13} aria-hidden />
              </button>
            </figure>
          ))}
          {photos.length === 0 && <p className="col-span-3 py-3 text-center text-[11px] text-noche/55 dark:text-papel/55">Sin fotos todavía. Añade la(s) primera(s).</p>}
        </div>
      )}

      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} disabled={full || busy} placeholder={full ? `Límite alcanzado (${limit})` : 'https://…/foto.jpg  o  /gallery/foto.jpg'} maxLength={500} aria-label="URL de la foto" className="input-base flex-1 !py-2 text-xs" />
        <input value={alt} onChange={(e) => setAlt(e.target.value)} disabled={full || busy} placeholder="Descripción (opcional)" maxLength={160} aria-label="Descripción de la foto" className="input-base sm:w-44 !py-2 text-xs" />
        <button type="button" onClick={add} disabled={full || busy || !url.trim()} aria-label="Añadir foto" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-noche text-gold transition enabled:hover:opacity-90 disabled:opacity-40 dark:bg-gold dark:text-noche">
          {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Plus size={18} aria-hidden />}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-red-500"><AlertCircle size={12} aria-hidden />{error}</p>}
      <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-widest text-noche/45 dark:text-papel/45">El servidor y la base de datos aplican el mismo límite</p>
    </fieldset>
  )
}
