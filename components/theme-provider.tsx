'use client'
// ── Tema día/noche: Auto (sistema + franja horaria) · Claro · Oscuro ──
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react'

export type ThemeMode = 'auto' | 'light' | 'dark'
type ResolvedTheme = 'light' | 'dark'

interface ThemeContextValue {
  mode: ThemeMode
  resolved: ResolvedTheme
  setMode: (m: ThemeMode) => void
  cycleMode: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const STORAGE_KEY = 'nexo-theme'

/** Resuelve "auto": prefers-color-scheme del sistema; si es diurno (6–18h) pero el SO pide oscuro o es de noche, gana la noche. */
function resolveAuto(): ResolvedTheme {
  if (typeof window === 'undefined') return 'dark'
  const hour = new Date().getHours()
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  if (systemDark) return 'dark'
  // franja horaria: 19:00–05:59 se sirve modo noche automáticamente
  if (hour >= 19 || hour < 6) return 'dark'
  return 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('auto')
  const [resolved, setResolved] = useState<ResolvedTheme>('dark')

  // Montar: leer preferencia guardada y aplicar
  useEffect(() => {
    const saved = (typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY)) as ThemeMode | null
    const initial: ThemeMode = saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'auto'
    setModeState(initial)
    setResolved(initial === 'auto' ? resolveAuto() : initial)
  }, [])

  // Aplicar clase `dark` al <html> y persistir
  useEffect(() => {
    const r = mode === 'auto' ? resolveAuto() : mode
    setResolved(r)
    const root = document.documentElement
    root.classList.toggle('dark', r === 'dark')
    root.style.colorScheme = r
    window.localStorage.setItem(STORAGE_KEY, mode)
  }, [mode])

  // Reaccionar a cambios del SO y del reloj (cada minuto) en modo auto
  useEffect(() => {
    if (mode !== 'auto') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setResolved(resolveAuto())
    mq.addEventListener('change', update)
    const timer = window.setInterval(update, 60_000)
    return () => {
      mq.removeEventListener('change', update)
      window.clearInterval(timer)
    }
  }, [mode])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolved === 'dark')
  }, [resolved])

  const setMode = useCallback((m: ThemeMode) => setModeState(m), [])
  const cycleMode = useCallback(
    () => setModeState((m) => (m === 'auto' ? 'light' : m === 'light' ? 'dark' : 'auto')),
    [],
  )

  const value = useMemo(() => ({ mode, resolved, setMode, cycleMode }), [mode, resolved, setMode, cycleMode])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>')
  return ctx
}

/** Script anti-parpadeo: aplica el tema correcto ANTES del primer paint. */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var m=localStorage.getItem('nexo-theme')||'auto';var r=m;if(m==='auto'){var h=new Date().getHours();var sd=window.matchMedia('(prefers-color-scheme: dark)').matches;r=sd||(h>=19||h<6)?'dark':'light'}var d=document.documentElement;d.classList.toggle('dark',r==='dark');d.style.colorScheme=r}catch(e){document.documentElement.classList.add('dark')}})()`
