// ── Store global de instalación PWA (v6.3) ───────────────────────
// Fuente única de verdad para el evento beforeinstallprompt:
// 1. Un script inline en <head> lo captura ANTES de que React
//    hidrate (ventana más temprana posible del ciclo de vida).
// 2. El evento vive en window.__nexoDeferredPrompt: persiste entre
//    renders, rutas y montajes; nadie puede "perderlo".
// 3. requestInstall() intenta la vía automática de inmediato y,
//    si aún no llegó el evento, espera una ventana corta.

export interface DeferredInstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type InstallResult = 'accepted' | 'dismissed' | 'unavailable' | 'error'

type WindowWithBIP = Window & {
  __nexoDeferredPrompt?: DeferredInstallPrompt | null
}

/** Script inline para <head>: captura beforeinstallprompt antes del primer paint. */
export const INSTALL_CAPTURE_SCRIPT = `(function(){try{window.__nexoDeferredPrompt=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__nexoDeferredPrompt=e;try{window.dispatchEvent(new Event('nexo:bip-captured'))}catch(_){}});window.addEventListener('appinstalled',function(){try{window.localStorage.setItem('nexo:installed','1')}catch(_){}});}catch(_){}})();`

/** El prompt diferido capturado (o null si aún no llega / no aplica). */
export function getDeferredPrompt(): DeferredInstallPrompt | null {
  if (typeof window === 'undefined') return null
  return (window as WindowWithBIP).__nexoDeferredPrompt ?? null
}

export function clearDeferredPrompt(): void {
  if (typeof window === 'undefined') return
  ;(window as WindowWithBIP).__nexoDeferredPrompt = null
}

async function invokePrompt(evt: DeferredInstallPrompt): Promise<InstallResult> {
  try {
    await evt.prompt()
    const { outcome } = await evt.userChoice
    clearDeferredPrompt()
    return outcome === 'accepted' ? 'accepted' : 'dismissed'
  } catch {
    // El prompt fue bloqueado/consumido por el navegador
    clearDeferredPrompt()
    return 'error'
  }
}

/**
 * Instalación automática con ventana de gracia.
 * - Si el evento ya existe → prompt() inmediato.
 * - Si no existe aún → espera hasta `waitMs` (def. 750ms) por si llega justo
 *   al interactuar; si llega, dispara prompt() de inmediato.
 * - 'unavailable' = no hay prompt (iOS/incógnito/bloqueado/no soportado).
 */
export async function requestInstall(waitMs = 750): Promise<InstallResult> {
  const existing = getDeferredPrompt()
  if (existing) return invokePrompt(existing)
  if (typeof window === 'undefined') return 'unavailable'

  return new Promise<InstallResult>((resolve) => {
    let settled = false
    const finish = (result: InstallResult) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      window.removeEventListener('nexo:bip-captured', onCapture)
      resolve(result)
    }
    const onCapture = () => {
      const evt = getDeferredPrompt()
      if (evt) void invokePrompt(evt).then(finish)
      else finish('unavailable')
    }
    const timer = window.setTimeout(() => {
      const evt = getDeferredPrompt()
      if (evt) void invokePrompt(evt).then(finish)
      else finish('unavailable')
    }, waitMs)
    window.addEventListener('nexo:bip-captured', onCapture)
  })
}
