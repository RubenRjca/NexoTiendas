'use client'
// ── Detección de modo app instalada (PWA) ────────────────────────
import { useEffect, useState } from 'react'

/** true cuando la app corre instalada (display-mode standalone/fullscreen o iOS standalone). */
export function useStandalone(): boolean {
  const [standalone, setStandalone] = useState(false)
  useEffect(() => {
    const mqStandalone = window.matchMedia('(display-mode: standalone)')
    const mqFullscreen = window.matchMedia('(display-mode: fullscreen)')
    const legacy = () => (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    const update = () => setStandalone(mqStandalone.matches || mqFullscreen.matches || legacy())
    update()
    mqStandalone.addEventListener?.('change', update)
    mqFullscreen.addEventListener?.('change', update)
    return () => {
      mqStandalone.removeEventListener?.('change', update)
      mqFullscreen.removeEventListener?.('change', update)
    }
  }, [])
  return standalone
}
