'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import type { Store } from '@/types'
import { StoreCard } from './store-card'

/** Carrusel horizontal de recomendados (VIP y Destacado) con scroll-snap. */
export function FeaturedCarousel({ stores }: { stores: Store[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const updateArrows = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setCanPrev(el.scrollLeft > 8)
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }, [])

  useEffect(() => {
    updateArrows()
    const el = trackRef.current
    if (!el) return
    el.addEventListener('scroll', updateArrows, { passive: true })
    const onResize = () => updateArrows()
    window.addEventListener('resize', onResize)
    return () => {
      el.removeEventListener('scroll', updateArrows)
      window.removeEventListener('resize', onResize)
    }
  }, [updateArrows])

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 460), behavior: 'smooth' })
  }

  if (stores.length === 0) return null

  return (
    <section aria-labelledby="destacados-title" className="mt-10">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/20 text-naranja dark:text-gold">
            <Sparkles size={22} aria-hidden />
          </span>
          <div>
            <h2 id="destacados-title" className="font-display text-xl font-extrabold tracking-tight text-noche dark:text-white sm:text-2xl">
              Recomendados por la red
            </h2>
            <p className="text-xs font-semibold text-noche/55 dark:text-papel/60">Tiendas VIP y Destacadas · verificadas y con tráfico nacional</p>
          </div>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => scrollBy(-1)} disabled={!canPrev} aria-label="Ver anteriores" className="flex h-11 w-11 items-center justify-center rounded-xl border border-noche/15 text-noche transition enabled:hover:border-gold enabled:hover:text-naranja disabled:opacity-30 dark:border-white/15 dark:text-papel dark:enabled:hover:text-gold">
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button type="button" onClick={() => scrollBy(1)} disabled={!canNext} aria-label="Ver siguientes" className="flex h-11 w-11 items-center justify-center rounded-xl border border-noche/15 text-noche transition enabled:hover:border-gold enabled:hover:text-naranja disabled:opacity-30 dark:border-white/15 dark:text-papel dark:enabled:hover:text-gold">
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="scrollbar-none -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2"
        role="list"
      >
        {stores.map((store) => (
          <div key={store.id} role="listitem" className="w-[300px] shrink-0 snap-start sm:w-[330px]">
            <StoreCard store={store} />
          </div>
        ))}
      </div>
    </section>
  )
}
