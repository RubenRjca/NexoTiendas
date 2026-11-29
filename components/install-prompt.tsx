'use client'
// ── Aviso inteligente de instalación PWA ─────────────────────────
// - Escucha beforeinstallprompt (Chrome/Edge/Android) y appinstalled.
// - Respeta si el usuario ya instaló o pospuso (7 días).
// - En iOS (sin beforeinstallprompt) muestra instrucciones manuales.
// - Se puede disparar manualmente con el evento global 'nexo:install'.
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Download, X, Share, PlusSquare, CheckCircle2 } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'nexo:install-dismissed'
const INSTALLED_KEY = 'nexo:installed'
const DISMISS_DAYS = 7

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [iosHint, setIosHint] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // @ts-expect-error propiedad propietaria de iOS Safari
      window.navigator.standalone === true
    if (isStandalone || window.localStorage.getItem(INSTALLED_KEY) === '1') {
      setInstalled(true)
      return
    }
    const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) ?? 0)
    const dismissedRecently = Date.now() - dismissedAt < DISMISS_DAYS * 24 * 60 * 60 * 1000

    const onBIP = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
      if (!dismissedRecently) setVisible(true)
    }
    const onInstalled = () => {
      window.localStorage.setItem(INSTALLED_KEY, '1')
      setInstalled(true)
      setVisible(false)
      setDeferred(null)
    }
    const onManualPrompt = () => {
      // Disparado por botones "Instalar app" del header/footer
      if (deferred) {
        void install()
        return
      }
      const ua = window.navigator.userAgent
      const isIos = /iphone|ipad|ipod/i.test(ua) && !/crios|fxios/i.test(ua)
      setIosHint(isIos)
      setVisible(true)
    }

    window.addEventListener('beforeinstallprompt', onBIP)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('nexo:install', onManualPrompt)

    const t = window.setTimeout(() => {
      const ua = window.navigator.userAgent
      const isIos = /iphone|ipad|ipod/i.test(ua) && !/crios|fxios/i.test(ua)
      if (isIos && !dismissedRecently) {
        setIosHint(true)
        setVisible(true)
      }
    }, 2500)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBIP)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('nexo:install', onManualPrompt)
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferred])

  async function install() {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === 'accepted') {
      window.localStorage.setItem(INSTALLED_KEY, '1')
      setInstalled(true)
    }
    setDeferred(null)
    setVisible(false)
  }

  function dismiss() {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setVisible(false)
  }

  if (installed || !visible) return null

  return (
    <div
      role="dialog"
      aria-label="Instalar Nexo Tiendas"
      className="fixed bottom-20 left-1/2 z-50 w-[min(94vw,26rem)] -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-noche p-4 text-papel shadow-glow">
        <Image src="/brand/isotipo.png" alt="Ícono de Nexo Tiendas" width={56} height={56} className="h-14 w-14 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold text-white">Instala Nexo Tiendas</p>
          {iosHint ? (
            <p className="mt-1 text-xs leading-snug text-papel/85">
              En iPhone/iPad: toca <Share size={12} className="inline" aria-label="Compartir" /> <b>Compartir</b> y luego{' '}
              <PlusSquare size={12} className="inline" aria-hidden /> <b>Añadir a pantalla de inicio</b>.
            </p>
          ) : (
            <p className="mt-1 text-xs leading-snug text-papel/85">Una sola app ligera con todas las tiendas y servicios de la red. Sin ocupar espacio.</p>
          )}
          {!iosHint && (
            <button type="button" onClick={install} className="btn-gold mt-2.5 !px-4 !py-2 text-xs">
              <Download size={14} aria-hidden /> Instalar app
            </button>
          )}
          {iosHint && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-gold"><CheckCircle2 size={12} aria-hidden /> Gratis · Menos de 1 MB</p>
          )}
        </div>
        <button type="button" onClick={dismiss} aria-label="Posponer aviso" className="rounded-lg p-1.5 text-papel/60 transition hover:bg-white/10 hover:text-white">
          <X size={16} aria-hidden />
        </button>
      </div>
    </div>
  )
}
