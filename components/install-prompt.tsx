'use client'
// ── Instalación PWA: automática primero, manual como respaldo (v6.3) ──
// - beforeinstallprompt se captura en <head> (INSTALL_CAPTURE_SCRIPT)
//   antes de React y persiste en window → nunca se pierde entre
//   renders ni cambios de ruta.
// - Botón del footer y banner: ejecuta requestInstall() → prompt nativo
//   inmediato; el modal con pasos detallados SOLO aparece si la instalación
//   automática no es posible (iOS, incógnito, Firefox, prompt consumido).
//   El FOOTER es el dueño de la guía/descripción completa.
// - Ícono de descarga de la barra superior ☰ (evento nexo:install-quick):
//   dispara el prompt nativo DIRECTAMENTE; jamás abre la guía. Si el prompt
//   no es posible, muestra un aviso breve (toast) remitiendo al botón del footer.
// - El banner automático respeta instalación previa y posponer 7 días.
import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import {
  Download, X, Share, PlusSquare, CheckCircle2, Menu, MonitorSmartphone,
  Copy, Check, Info, Globe, Smartphone,
} from 'lucide-react'
import { getDeferredPrompt, requestInstall, clearDeferredPrompt } from '@/lib/install-prompt'

const DISMISS_KEY = 'nexo:install-dismissed'
const INSTALLED_KEY = 'nexo:installed'
const DISMISS_DAYS = 7
const MANUAL_WAIT_MS = 750 // ventana de gracia si el evento llega justo al pulsar

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isIosOther: false, isAndroid: false, isFirefox: false, isSafariDesktop: false }
  }
  const ua = navigator.userAgent
  const apple = /iphone|ipad|ipod/i.test(ua)
  const criosStyle = /crios|fxios|edgios/i.test(ua)
  const isIos = apple && !criosStyle
  const isIosOther = apple && criosStyle
  const isAndroid = /android/i.test(ua)
  const isFirefox = /firefox|fxios/i.test(ua)
  const isSafariDesktop = !apple && !isAndroid && /safari/i.test(ua) && !/chrome|chromium|crios|edg/i.test(ua)
  return { isIos, isIosOther, isAndroid, isFirefox, isSafariDesktop }
}

export function InstallPrompt() {
  const [hasDeferred, setHasDeferred] = useState(false)
  const [visible, setVisible] = useState(false)      // banner automático
  const [guideOpen, setGuideOpen] = useState(false)  // pasos manuales (respaldo)
  const [autoFailed, setAutoFailed] = useState(false) // el modal nace de un fallo/ausencia de auto-instalación
  const [installed, setInstalled] = useState(false)
  const [iosHint, setIosHint] = useState(false)
  const [copied, setCopied] = useState(false)
  const [quickToast, setQuickToast] = useState(false) // aviso breve del ícono superior

  const platform = detectPlatform()

  const syncDeferred = useCallback(() => {
    setHasDeferred(Boolean(getDeferredPrompt()))
  }, [])

  // Instalación automática → prompt nativo; si no es posible → guía manual
  const install = useCallback(async () => {
    const result = await requestInstall(MANUAL_WAIT_MS)
    if (result === 'accepted') {
      window.localStorage.setItem(INSTALLED_KEY, '1')
      setInstalled(true)
      setGuideOpen(false)
      setVisible(false)
      return
    }
    if (result === 'dismissed') {
      setVisible(false)
      setHasDeferred(false)
      return
    }
    // 'unavailable' | 'error' → respaldo manual con aviso explícito
    const p = detectPlatform()
    setIosHint(p.isIos || p.isIosOther)
    setAutoFailed(true)
    setGuideOpen(true)
    setHasDeferred(false)
  }, [])

  // Descarga directa desde la barra superior: SIEMPRE prompt nativo o toast breve.
  // Nunca abre la guía de pasos (esa vive en el botón del footer).
  const installQuick = useCallback(async () => {
    const result = await requestInstall(MANUAL_WAIT_MS)
    if (result === 'accepted') {
      window.localStorage.setItem(INSTALLED_KEY, '1')
      setInstalled(true)
      setVisible(false)
      setGuideOpen(false)
      return
    }
    if (result === 'dismissed') {
      setVisible(false)
      setHasDeferred(false)
      return
    }
    // 'unavailable' | 'error' → toast breve, sin descripción ni modal
    setHasDeferred(false)
    setQuickToast(true)
    window.setTimeout(() => setQuickToast(false), 5000)
  }, [])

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

    // Sincronizar con la captura temprana en <head> (pudo ocurrir ANTES de montar)
    syncDeferred()
    if (getDeferredPrompt() && !dismissedRecently) { setIosHint(false); setVisible(true) }

    const onCapture = () => {
      setHasDeferred(true)
      if (!dismissedRecently) { setIosHint(false); setVisible(true) }
    }
    const onInstalled = () => {
      window.localStorage.setItem(INSTALLED_KEY, '1')
      setInstalled(true)
      setVisible(false)
      setGuideOpen(false)
      clearDeferredPrompt()
      setHasDeferred(false)
    }
    const onManualPrompt = () => { void install() }
    // Vía rápida (ícono de la barra superior): descarga directa, sin modales
    const onQuickPrompt = () => { void installQuick() }

    window.addEventListener('nexo:bip-captured', onCapture)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('nexo:install', onManualPrompt)
    window.addEventListener('nexo:install-quick', onQuickPrompt)

    // iOS nunca emite beforeinstallprompt: ofrecer instrucciones
    const t = window.setTimeout(() => {
      const p = detectPlatform()
      if ((p.isIos || p.isIosOther) && !dismissedRecently) {
        setIosHint(true)
        setVisible(true)
      }
    }, 2500)

    return () => {
      window.removeEventListener('nexo:bip-captured', onCapture)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('nexo:install', onManualPrompt)
      window.removeEventListener('nexo:install-quick', onQuickPrompt)
      window.clearTimeout(t)
    }
  }, [install, installQuick, syncDeferred])

  // Escape cierra la guía
  useEffect(() => {
    if (!guideOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setGuideOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [guideOpen])

  const dismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setVisible(false)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const openGuide = () => {
    const p = detectPlatform()
    setIosHint(p.isIos || p.isIosOther)
    setAutoFailed(true) // se llega aquí solo cuando la auto-instalación no está disponible
    setGuideOpen(true)
  }

  // ── Pasos manuales según plataforma (respaldo) ─────────────────
  const guideSteps: { icon: React.ReactNode; text: React.ReactNode }[] = (() => {
    const p = platform
    if (p.isIos) {
      return [
        { icon: <Share size={18} aria-hidden />, text: <>Toca el botón <b>Compartir</b> (cuadrado con una flecha hacia arriba) en la barra inferior de Safari.</> },
        { icon: <PlusSquare size={18} aria-hidden />, text: <>Desliza hacia abajo y toca <b>“Añadir a pantalla de inicio”</b>.</> },
        { icon: <CheckCircle2 size={18} aria-hidden />, text: <>Confirma con <b>“Añadir”</b> arriba a la derecha. El ícono de Nexo Tiendas aparecerá junto a tus apps.</> },
      ]
    }
    if (p.isIosOther) {
      return [
        { icon: <Smartphone size={18} aria-hidden />, text: <>En iPhone/iPad la instalación solo está disponible desde <b>Safari</b>. Abre esta misma dirección en Safari.</> },
        { icon: <Share size={18} aria-hidden />, text: <>En Safari: toca <b>Compartir</b> y luego <b>“Añadir a pantalla de inicio”</b>.</> },
      ]
    }
    if (p.isAndroid && p.isFirefox) {
      return [
        { icon: <Menu size={18} aria-hidden />, text: <>En Firefox: toca el menú <b>⋮</b> (arriba a la derecha) y busca <b>“Instalar”</b> o <b>“Añadir a pantalla principal”</b>.</> },
        { icon: <Globe size={18} aria-hidden />, text: <>¿No aparece? Abre <b>Chrome o Edge</b>, visita nexotiendas.vercel.app y usa su menú <b>⋮ → Instalar app</b>.</> },
      ]
    }
    if (p.isAndroid) {
      return [
        { icon: <Menu size={18} aria-hidden />, text: <>Toca el menú <b>⋮</b> (arriba a la derecha de Chrome/Edge).</> },
        { icon: <Download size={18} aria-hidden />, text: <>Toca <b>“Instalar app”</b> o <b>“Añadir a pantalla principal”</b>.</> },
        { icon: <CheckCircle2 size={18} aria-hidden />, text: <>Confirma con <b>“Instalar”</b>. Listo: el ícono queda en tu pantalla de inicio.</> },
      ]
    }
    if (p.isSafariDesktop) {
      return [
        { icon: <Share size={18} aria-hidden />, text: <>En Safari 17+ (macOS Sonoma): menú <b>Archivo → “Añadir al Dock…”</b>.</> },
        { icon: <Globe size={18} aria-hidden />, text: <>O desde <b>Chrome/Edge</b>: menú <b>⋮ → “Guardar y compartir → Instalar Nexo Tiendas”</b>.</> },
      ]
    }
    return [
      { icon: <MonitorSmartphone size={18} aria-hidden />, text: <>En la <b>barra de direcciones</b> busca el ícono de instalar (monitor con flecha) y haz clic.</> },
      { icon: <Menu size={18} aria-hidden />, text: <>O abre el menú <b>⋮</b> (arriba a la derecha) → <b>“Instalar Nexo Tiendas…”</b> / <b>“Guardar y compartir → Instalar”</b>.</> },
      { icon: <CheckCircle2 size={18} aria-hidden />, text: <>Confirma con <b>“Instalar”</b>. La app se abrirá en su propia ventana.</> },
    ]
  })()

  if (installed) return null

  return (
    <>
      {/* ════════ Banner automático (no intrusivo, posponer 7 días) ════════ */}
      {visible && (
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
                  <b>Añadir a pantalla de inicio</b>.
                </p>
              ) : (
                <p className="mt-1 text-xs leading-snug text-papel/85">Una sola app ligera con todas las tiendas y servicios de la red.</p>
              )}
              {hasDeferred ? (
                <button type="button" onClick={() => void install()} className="btn-gold mt-2.5 !px-4 !py-2 text-xs">
                  <Download size={14} aria-hidden /> Instalar app
                </button>
              ) : (
                <button type="button" onClick={openGuide} className="btn-gold mt-2.5 !px-4 !py-2 text-xs">
                  <Download size={14} aria-hidden /> Ver cómo instalarla
                </button>
              )}
            </div>
            <button type="button" onClick={dismiss} aria-label="Posponer aviso" className="rounded-lg p-1.5 text-papel/60 transition hover:bg-white/10 hover:text-white">
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>
      )}

      {/* ════════ Respaldo manual (solo cuando la auto-instalación no es posible) ════════ */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cómo instalar Nexo Tiendas"
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
        >
          <button aria-label="Cerrar guía de instalación" onClick={() => setGuideOpen(false)} className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[2px]" />
          <div className="guide-rise relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-papel p-6 text-noche shadow-2xl dark:bg-noche-800 dark:text-papel sm:rounded-3xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Image src="/brand/isotipo.png" alt="" width={44} height={44} className="h-11 w-11 rounded-xl" />
                <div>
                  <h2 className="font-display text-base font-extrabold leading-tight text-noche dark:text-white">Instalar Nexo Tiendas</h2>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-naranja dark:text-gold">Pasos manuales</p>
                </div>
              </div>
              <button type="button" onClick={() => setGuideOpen(false)} aria-label="Cerrar" className="rounded-xl border border-noche/15 p-2 text-noche/70 transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel/75 dark:hover:text-gold">
                <X size={18} aria-hidden />
              </button>
            </div>

            {/* Aviso explícito: la instalación automática no se pudo iniciar */}
            {autoFailed && (
              <p className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-[11px] leading-snug text-amber-800 dark:text-amber-300">
                <Info size={15} aria-hidden className="mt-0.5 shrink-0" />
                <span>
                  <b>No se pudo iniciar la instalación automática</b> en este navegador o entorno
                  (por ejemplo en modo incógnito/privado o en navegadores sin soporte de PWA).
                  Usa los pasos manuales de abajo o copia el enlace y ábrelo en una <b>ventana normal</b>.
                </span>
              </p>
            )}

            <ol className="mt-4 space-y-3">
              {guideSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 rounded-2xl border border-noche/10 bg-noche/[0.03] p-3 dark:border-white/10 dark:bg-white/5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-naranja dark:text-gold">{step.icon}</span>
                  <span className="min-w-0 text-[13px] leading-snug text-noche/85 dark:text-papel/85">
                    <span className="mr-1 font-display font-extrabold text-naranja dark:text-gold">{i + 1}.</span>{step.text}
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => void copyLink()} className="btn-ghost flex-1 !px-3 !py-2.5 text-xs">
                {copied ? <Check size={15} aria-hidden className="text-emerald-500" /> : <Copy size={15} aria-hidden />}
                {copied ? '¡Enlace copiado!' : 'Copiar enlace'}
              </button>
              {hasDeferred && (
                <button type="button" onClick={() => void install()} className="btn-gold flex-1 !px-3 !py-2.5 text-xs">
                  <Download size={15} aria-hidden /> Instalar ahora
                </button>
              )}
            </div>

            {!hasDeferred && (
              <button type="button" onClick={() => setGuideOpen(false)} className="mt-2 w-full rounded-xl py-2.5 text-center text-[12px] font-bold text-noche/60 underline-offset-4 transition hover:text-noche hover:underline dark:text-papel/60 dark:hover:text-papel">
                Entendido, seguir navegando
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toast breve del ícono de descarga de la barra superior (jamás abre la guía) */}
      {quickToast && (
        <div role="status" aria-live="polite" className="fixed bottom-24 left-1/2 z-[70] w-[min(92vw,24rem)] -translate-x-1/2 rounded-2xl border border-gold/40 bg-noche px-4 py-3 text-center text-[12px] font-semibold leading-snug text-papel shadow-glow md:bottom-8">
          No pudimos abrir la descarga directa en este navegador. Usa el botón <b className="text-gold">“Instalar gratis”</b> al final de la página.
        </div>
      )}
    </>
  )
}
