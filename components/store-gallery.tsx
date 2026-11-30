'use client'
// ── Galería de fotos destacadas (límite estricto por plan) ───────
// Básico 2 · Destacado 5 · VIP 12. next/image (WebP automático),
// dimensiones controladas y lazy loading. Lightbox accesible.
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { X, Camera, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Plan, StorePhoto } from '@/types'
import { PLAN_PHOTO_LIMIT } from '@/lib/constants'

export function StoreGallery({ photos, plan }: { photos: StorePhoto[]; plan: Plan }) {
  const limit = PLAN_PHOTO_LIMIT[plan]
  const items = photos.slice(0, limit) // el límite también se aplica en servidor/BD
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    if (active === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
      if (e.key === 'ArrowRight') setActive((a) => (a === null ? a : (a + 1) % items.length))
      if (e.key === 'ArrowLeft') setActive((a) => (a === null ? a : (a - 1 + items.length) % items.length))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, items.length])

  if (items.length === 0) return null

  return (
    <section aria-label="Galería del negocio" className="mt-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest text-noche/60 dark:text-papel/60">
          <Camera size={15} aria-hidden /> Galería destacada
        </h2>
        <span className="text-[10px] font-bold uppercase tracking-wide text-noche/45 dark:text-papel/45">{items.length}/{limit} fotos</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((photo, i) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Ampliar foto ${i + 1}: ${photo.alt || 'foto del negocio'}`}
            className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-noche/10 bg-noche/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-white/10"
          >
            <Image
              src={photo.url}
              alt={photo.alt || `Foto ${i + 1} del negocio`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
              className="object-cover transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {active !== null && (
        <div role="dialog" aria-modal="true" aria-label="Visor de fotos" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm" onClick={() => setActive(null)}>
          <button type="button" aria-label="Cerrar visor" onClick={() => setActive(null)} className="absolute right-4 top-4 rounded-full border border-white/20 p-2 text-white/80 transition hover:text-white"><X size={22} aria-hidden /></button>
          {items.length > 1 && (
            <button type="button" aria-label="Foto anterior" onClick={(e) => { e.stopPropagation(); setActive((active - 1 + items.length) % items.length) }} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-white/20 p-2 text-white/80 transition hover:text-white sm:left-4"><ChevronLeft size={26} aria-hidden /></button>
          )}
          <figure className="max-h-[82vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={items[active].url} alt={items[active].alt} className="max-h-[74vh] w-auto rounded-2xl object-contain" />
            {items[active].alt && <figcaption className="mt-2 text-center text-xs text-white/75">{items[active].alt}</figcaption>}
          </figure>
          {items.length > 1 && (
            <button type="button" aria-label="Foto siguiente" onClick={(e) => { e.stopPropagation(); setActive((active + 1) % items.length) }} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-white/20 p-2 text-white/80 transition hover:text-white sm:right-4"><ChevronRight size={26} aria-hidden /></button>
          )}
        </div>
      )}
    </section>
  )
}
