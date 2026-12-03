'use client'
import { Moon, Sun, MonitorSmartphone } from 'lucide-react'
import { useTheme } from './theme-provider'

const NEXT_LABEL = { auto: 'Cambiar a modo claro', light: 'Cambiar a modo oscuro', dark: 'Cambiar a modo automático' } as const

export function ThemeToggle() {
  const { mode, cycleMode } = useTheme()
  const Icon = mode === 'auto' ? MonitorSmartphone : mode === 'light' ? Sun : Moon
  return (
    <button
      type="button"
      onClick={cycleMode}
      aria-label={NEXT_LABEL[mode]}
      title={mode === 'auto' ? 'Tema automático (sistema + hora)' : mode === 'light' ? 'Tema claro' : 'Tema oscuro'}
      className="flex h-9 w-9 items-center justify-center rounded-xl sm:h-11 sm:w-11 border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold"
    >
      <Icon size={20} strokeWidth={2} aria-hidden />
    </button>
  )
}
