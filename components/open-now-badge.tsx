'use client'
// ── Insignia en vivo "Abierto ahora / Cerrado" (v6) ──────────────
// Recalcula cada minuto en hora local de la tienda (América/Caracas).
// Antes del montaje en cliente renderiza un marcador neutro de la misma
// altura para no descuadrar las tarjetas ni provocar hydration mismatch.
import { useEffect, useState } from 'react'
import { openState } from '@/lib/opening-hours'
import type { OpeningBlock } from '@/types'

export function OpenNowBadge({ hours, className = '' }: { hours?: OpeningBlock[] | null; className?: string }) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [])

  if (!now) {
    return <span className={`inline-flex h-5 w-24 animate-pulse rounded-full bg-noche/10 dark:bg-white/10 ${className}`} aria-hidden />
  }
  const st = openState(hours, now)
  if (!st) return null
  const open = st.status === 'open'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${
        open
          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
          : 'bg-red-500/10 text-red-600 dark:text-red-400'
      } ${className}`}
      title={st.nextLabel ?? undefined}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-500' : 'bg-red-500'}`} aria-hidden />
      {st.label}
      {st.nextLabel && <span className="font-semibold normal-case tracking-normal opacity-80">· {st.nextLabel}</span>}
    </span>
  )
}
