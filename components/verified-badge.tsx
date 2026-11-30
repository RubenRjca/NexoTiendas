// ── Insignias de confianza (v3) ─────────────────────────────────
// none    → Perfil registrado (ámbar/gris, discreta): "Verifica antes de realizar pagos"
// verified→ Tienda Verificada (sello verde): comercio validado por administración
// physical→ Tienda Física Auditada (sello dorado): local físico comprobado
import { BadgeCheck, ShieldAlert, Award } from 'lucide-react'
import type { VerificationTier } from '@/types'

const STYLES: Record<VerificationTier, { cls: string; label: string; title: string; Icon: typeof BadgeCheck }> = {
  none: {
    cls: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300',
    label: 'Perfil registrado',
    title: 'Perfil registrado — Verifica antes de realizar pagos',
    Icon: ShieldAlert,
  },
  verified: {
    cls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    label: 'Verificada',
    title: 'Tienda Verificada: comercio validado por administración de Nexo',
    Icon: BadgeCheck,
  },
  physical: {
    cls: 'border-gold/60 bg-gradient-to-r from-amber-400/25 via-yellow-300/25 to-amber-400/25 text-amber-700 dark:text-gold',
    label: 'Física Auditada',
    title: 'Tienda Física Auditada: Nexo comprobó el local físico de este comercio',
    Icon: Award,
  },
}

export function VerifiedBadge({
  tier,
  className = '',
  withNotice = false,
}: {
  tier?: VerificationTier
  className?: string
  /** En la ficha muestra el aviso completo para perfiles sin verificar */
  withNotice?: boolean
}) {
  const t: VerificationTier = tier ?? 'verified'
  const { cls, label, title, Icon } = STYLES[t]
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cls} ${className}`}
        title={title}
      >
        <Icon size={11} aria-hidden strokeWidth={2.5} /> {label}
      </span>
      {withNotice && t === 'none' && (
        <span className="max-w-xs text-[11px] font-medium leading-snug text-amber-700/90 dark:text-amber-300/85">
          Perfil registrado — Verifica antes de realizar pagos
        </span>
      )}
    </span>
  )
}
