// ── Insignia de tienda verificada ─────────────────────────────────
import { BadgeCheck } from 'lucide-react'

export function VerifiedBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400 ${className}`}
      title="Tienda verificada y activa en la red"
    >
      <BadgeCheck size={11} aria-hidden /> Verificada
    </span>
  )
}
