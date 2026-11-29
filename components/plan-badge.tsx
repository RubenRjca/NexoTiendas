import { Crown, BadgeCheck, Store as StoreIcon } from 'lucide-react'
import type { Plan } from '@/types'

const STYLES: Record<Plan, { label: string; className: string; Icon: typeof Crown }> = {
  vip: {
    label: 'VIP',
    className: 'bg-gradient-to-r from-gold to-amber-300 text-noche shadow-[0_0_14px_rgba(241,196,15,0.45)]',
    Icon: Crown,
  },
  destacado: {
    label: 'Destacado',
    className: 'bg-gradient-to-r from-naranja to-amber-500 text-white',
    Icon: BadgeCheck,
  },
  basico: {
    label: 'Básico',
    className: 'bg-noche/5 text-noche/70 dark:bg-white/10 dark:text-papel/75',
    Icon: StoreIcon,
  },
}

export function PlanBadge({ plan }: { plan: Plan }) {
  const { label, className, Icon } = STYLES[plan]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-[10px] font-extrabold uppercase tracking-wider ${className}`}>
      <Icon size={11} strokeWidth={2.5} aria-hidden /> {label}
    </span>
  )
}
