'use client'
// ── Detección automática de entorno (v6) ─────────────────────────
// Sin botones de modo: decide en cliente según display-mode, ancho de
// pantalla y user agent de Smart TV.
//  SSR / primer render de cliente → 'web_desktop' (neutro); el atributo
//  data-experience se fija antes del primer paint con EXPERIENCE_BOOTSTRAP_SCRIPT.
import { useEffect, useState } from 'react'

export type DeviceExperience = 'app_installed' | 'web_mobile' | 'web_tablet' | 'web_desktop' | 'web_tv'

const TV_UA = /smart-tv|smarttv|tizen|web0?s|webos|bravia|netcast|viera|googletv|appletv|hbbtv|maple|internet tv/i

export function detectExperience(): DeviceExperience {
  if (typeof window === 'undefined') return 'web_desktop'
  const mqStandalone = window.matchMedia('(display-mode: standalone)')
  const mqFullscreen = window.matchMedia('(display-mode: fullscreen)')
  const legacyStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  if (mqStandalone.matches || mqFullscreen.matches || legacyStandalone) return 'app_installed'
  const w = window.innerWidth
  if (TV_UA.test(window.navigator.userAgent) || w >= 1680) return 'web_tv'
  if (w >= 1024) return 'web_desktop'
  if (w >= 640) return 'web_tablet'
  return 'web_mobile'
}

/** Script bloqueante para <head>: fija data-experience antes del primer paint (sin flash). */
export const EXPERIENCE_BOOTSTRAP_SCRIPT = `(function(){try{var m=window.matchMedia('(display-mode: standalone)'),f=window.matchMedia('(display-mode: fullscreen)');var app=m.matches||f.matches||(window.navigator.standalone===true);var ua=window.navigator.userAgent||'';var tvUa=/smart-tv|smarttv|tizen|web0?s|webos|bravia|netcast|viera|googletv|appletv|hbbtv|maple|internet tv/i.test(ua);var w=window.innerWidth;var exp=app?'app_installed':(tvUa||w>=1680?'web_tv':(w>=1024?'web_desktop':(w>=640?'web_tablet':'web_mobile')));document.documentElement.setAttribute('data-experience',exp);}catch(e){}})();`

export function useDeviceExperience(): DeviceExperience {
  const [exp, setExp] = useState<DeviceExperience>(() =>
    typeof document !== 'undefined'
      ? (document.documentElement.getAttribute('data-experience') as DeviceExperience | null) ?? 'web_desktop'
      : 'web_desktop',
  )
  useEffect(() => {
    const update = () => {
      const next = detectExperience()
      document.documentElement.setAttribute('data-experience', next)
      setExp(next)
    }
    update()
    const mqS = window.matchMedia('(display-mode: standalone)')
    const mqF = window.matchMedia('(display-mode: fullscreen)')
    mqS.addEventListener?.('change', update)
    mqF.addEventListener?.('change', update)
    window.addEventListener('resize', update)
    return () => {
      mqS.removeEventListener?.('change', update)
      mqF.removeEventListener?.('change', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return exp
}
