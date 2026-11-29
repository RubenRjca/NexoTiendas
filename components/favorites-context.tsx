'use client'
// ── Favoritos e historial — invitado primero, sin fricción ───────
// Persistencia SOLO en localStorage (datos no sensibles). Las cuentas
// Supabase (ver /cuenta) sincronizan favoritos cuando están configuradas.
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react'
import type { HistoryEntry } from '@/types'

interface FavoritesContextValue {
  hydrated: boolean
  favorites: string[]
  history: HistoryEntry[]
  isFavorite: (slug: string) => boolean
  toggleFavorite: (slug: string) => void
  replaceFavorites: (slugs: string[]) => void
  recordVisit: (slug: string) => void
  clearHistory: () => void
  removeFavorite: (slug: string) => void
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)
const FAV_KEY = 'nexo:favorites'
const HISTORY_KEY = 'nexo:history'

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    setFavorites(safeParse<string[]>(window.localStorage.getItem(FAV_KEY), []))
    setHistory(safeParse<HistoryEntry[]>(window.localStorage.getItem(HISTORY_KEY), []))
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(FAV_KEY, JSON.stringify(favorites))
  }, [favorites, hydrated])
  useEffect(() => {
    if (hydrated) window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  }, [history, hydrated])

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites])
  const toggleFavorite = useCallback(
    (slug: string) => setFavorites((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [slug, ...f])),
    [],
  )
  const removeFavorite = useCallback((slug: string) => setFavorites((f) => f.filter((s) => s !== slug)), [])
  const replaceFavorites = useCallback((slugs: string[]) => setFavorites([...new Set(slugs)].slice(0, 500)), [])
  const recordVisit = useCallback(
    (slug: string) =>
      setHistory((h) => [{ slug, visitedAt: Date.now() }, ...h.filter((e) => e.slug !== slug)].slice(0, 50)),
    [],
  )
  const clearHistory = useCallback(() => setHistory([]), [])

  const value = useMemo(
    () => ({ hydrated, favorites, history, isFavorite, toggleFavorite, replaceFavorites, recordVisit, clearHistory, removeFavorite }),
    [hydrated, favorites, history, isFavorite, toggleFavorite, replaceFavorites, recordVisit, clearHistory, removeFavorite],
  )
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites debe usarse dentro de <FavoritesProvider>')
  return ctx
}
