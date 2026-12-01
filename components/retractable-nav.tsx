'use client'
// ── Riel/cajón retráctil de íconos (v6.4) ────────────────────────
// SOLO aparece en Vista App Instalada y en vistas amplias (PC/Laptop/TV).
// En navegador móvil y tablet queda oculto.
//
// VISTA APP INSTALADA (v6.4):
//  · Inicia MINIMIZADA; el botón Home superior es el ÚNICO toggle
//    (1 toque despliega las opciones, 1 toque las oculta).
//  · Sin logotipo en la barra lateral: el logo vive únicamente en la
//    barra superior de la app.
//  · Ancho reducido (<1024px): expandido = CAJÓN sobre overlay suave;
//    el contenido detrás conserva sus dimensiones.
//
// VISTA PC / LAPTOP / TV (intactas desde v6.1):
//  · Riel inline ≥1024px con logo, ítems y botón contraer/expandir inferior.
//
// Día/Noche: superficie clara en modo día, #0A1633 en noche; acento dorado #F1C40F.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import {
  Home, Heart, Ticket, Tag, Briefcase, BellRing, Megaphone, ShieldCheck, Settings, X,
  PanelLeftClose, PanelLeftOpen,
} from 'lucide-react'
import { useDeviceExperience } from '@/components/use-device-experience'

const HOME_ITEM = { href: '/', label: 'Inicio / Explorar', Icon: Home, match: (p: string) => p === '/' } as const
const APP_ITEMS = [
  { href: '/favoritos', label: 'Favoritos y Seguidos', Icon: Heart, match: (p: string) => p.startsWith('/favoritos') },
  { href: '/?cupones=1#explorar', label: 'Cupones', Icon: Ticket, match: () => false },
  { href: '/ofertas', label: 'Ofertas y Premios', Icon: Tag, match: (p: string) => p.startsWith('/ofertas') },
  { href: '/trabajos', label: 'Trabajos', Icon: Briefcase, match: (p: string) => p.startsWith('/trabajos') },
  { href: '/cuenta', label: 'Alertas', Icon: BellRing, match: () => false },
  { href: '/difusion', label: 'Difusión', Icon: Megaphone, match: (p: string) => p.startsWith('/difusion') },
  { href: '/seguridad', label: 'Seguridad y Términos', Icon: ShieldCheck, match: (p: string) => p.startsWith('/seguridad') || p.startsWith('/terminos') },
  { href: '/cuenta', label: 'Configuración / Cuenta', Icon: Settings, match: (p: string) => p.startsWith('/cuenta') },
] as const
const WIDE_ITEMS = [HOME_ITEM, ...APP_ITEMS] as const

const STORAGE_KEY = 'nexo:rail-expanded'
const WIDE_QUERY = '(min-width: 1024px)'

/** true en escritorio/TV (≥1024px): modo riel inline. false: modo cajón. */
function useWideViewport(): boolean {
  const [wide, setWide] = useState(true)
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY)
    const update = () => setWide(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    window.addEventListener('resize', update)
    return () => {
      mq.removeEventListener?.('change', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return wide
}

export function RetractableNav() {
  const exp = useDeviceExperience()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  // Inicia MINIMIZADA por defecto
  const [expanded, setExpanded] = useState(false)
  const wide = useWideViewport()

  // NUNCA en navegador móvil ni en tablet: solo app instalada o vistas amplias
  const visible = exp === 'app_installed' || exp === 'web_desktop' || exp === 'web_tv'
  const appMode = exp === 'app_installed'
  const ITEMS = appMode ? APP_ITEMS : WIDE_ITEMS

  useEffect(() => {
    try { setExpanded(window.localStorage.getItem(STORAGE_KEY) === '1') } catch { setExpanded(false) }
    setMounted(true)
  }, [])

  const setOpen = (value: boolean) => {
    setExpanded(value)
    try { window.localStorage.setItem(STORAGE_KEY, value ? '1' : '0') } catch { /* noop */ }
  }
  const toggle = () => setOpen(!expanded)

  // Escape cierra el cajón (modo ancho reducido)
  useEffect(() => {
    if (!expanded || wide) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, wide])

  // rail-open (desplaza contenido 224px) SOLO en vistas amplias.
  // En modo cajón el contenido conserva siempre sus dimensiones.
  useEffect(() => {
    const root = document.documentElement
    if (mounted && visible && expanded && wide) root.classList.add('rail-open')
    else root.classList.remove('rail-open')
    return () => root.classList.remove('rail-open')
  }, [mounted, visible, expanded, wide])

  if (!mounted || !visible) return null

  // ── Ítems (ids para aria-controls) ─────────────────────────────
  const itemList = (withLabels: boolean, onNavigate?: () => void) => (
    <ul id="nexo-app-rail-items" className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-1.5">
      {ITEMS.map(({ href, label, Icon, match }) => {
        const active = match(pathname)
        return (
          <li key={label} className="group relative">
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              aria-label={label}
              title={withLabels ? undefined : label}
              className={`flex h-11 items-center gap-3 rounded-xl px-2 outline-none transition focus-visible:ring-2 focus-visible:ring-gold ${
                active
                  ? 'bg-gold text-noche'
                  : 'text-noche/75 hover:bg-noche/5 hover:text-noche dark:text-papel/75 dark:hover:bg-white/5 dark:hover:text-white'
              } ${withLabels ? '' : 'justify-center'}`}
            >
              <Icon size={withLabels ? 19 : 20} strokeWidth={2.2} aria-hidden className="shrink-0" />
              {withLabels && <span className="truncate text-[12px] font-bold">{label}</span>}
            </Link>
            {!withLabels && (
              <span
                role="tooltip"
                aria-hidden
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-noche/10 bg-noche px-2.5 py-1.5 text-[11px] font-bold text-papel opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 dark:border-white/10"
              >
                {label}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )

  // ── SOLO Vista App Instalada: botón Home = ÚNICO toggle ────────
  const homeToggle = (withLabel: boolean) => (
    <div className="shrink-0 border-b border-noche/10 p-1.5 dark:border-white/10">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={expanded}
        aria-controls="nexo-app-rail-items"
        aria-label={expanded ? 'Ocultar las opciones del menú' : 'Mostrar las opciones del menú'}
        title={expanded ? 'Ocultar opciones' : 'Mostrar opciones'}
        className={`group relative flex h-12 w-full items-center gap-3 rounded-xl px-2 outline-none transition focus-visible:ring-2 focus-visible:ring-gold ${
          expanded
            ? 'bg-gold text-noche'
            : 'text-noche/80 hover:bg-noche/5 hover:text-noche dark:text-papel/80 dark:hover:bg-white/5 dark:hover:text-gold'
        } ${withLabel ? '' : 'justify-center'}`}
      >
        <Home size={22} strokeWidth={2.2} aria-hidden className="shrink-0" />
        {withLabel && <span className="truncate text-[12px] font-extrabold">Menú</span>}
        {!withLabel && (
          <span
            role="tooltip"
            aria-hidden
            className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-noche/10 bg-noche px-2.5 py-1.5 text-[11px] font-bold text-papel opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 dark:border-white/10"
          >
            Mostrar / ocultar opciones
          </span>
        )}
      </button>
    </div>
  )

  // ── SOLO PC/Laptop/TV (v6.1, sin cambios): marca + toggle inferior ──
  const brand = (withLabel: boolean) => (
    <div className="flex h-16 shrink-0 items-center gap-2 border-b border-noche/10 px-2.5 dark:border-white/10 sm:h-[4.5rem]">
      <Link href="/" aria-label="Nexo Tiendas — inicio" className="flex min-w-0 items-center gap-2 rounded-xl p-1 transition hover:bg-noche/5 dark:hover:bg-white/5">
        <Image src="/brand/isotipo.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg" />
        {withLabel && (
          <span className="min-w-0 font-display text-[11px] font-extrabold leading-tight text-noche dark:text-white">
            NEXO<br /><span className="text-naranja dark:text-gold">TIENDAS</span>
          </span>
        )}
      </Link>
    </div>
  )
  const toggleButton = (withLabel: boolean) => (
    <div className="shrink-0 border-t border-noche/10 p-1.5 dark:border-white/10">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={expanded}
        aria-controls="nexo-app-rail-items"
        aria-label={expanded ? 'Minimizar el menú de la app' : 'Expandir el menú de la app'}
        title={expanded ? 'Minimizar' : 'Expandir'}
        className={`flex h-11 w-full items-center gap-3 rounded-xl px-2 text-noche/70 outline-none transition hover:bg-noche/5 hover:text-naranja focus-visible:ring-2 focus-visible:ring-gold dark:text-papel/70 dark:hover:bg-white/5 dark:hover:text-gold ${withLabel ? '' : 'justify-center'}`}
      >
        {expanded
          ? <PanelLeftClose size={20} aria-hidden className="shrink-0" />
          : <PanelLeftOpen size={20} aria-hidden className="shrink-0" />}
        {withLabel && <span className="text-[12px] font-bold">Minimizar</span>}
      </button>
    </div>
  )

  // ════════ VISTA APP INSTALADA · MODO CAJÓN (ancho reducido) ════════
  if (appMode && !wide) {
    return (
      <>
        {/* Tira minimizada fija (solo íconos). Inicia minimizada. */}
        <nav
          id="nexo-app-rail"
          aria-label="Navegación de la app"
          className="fixed inset-y-0 left-0 z-40 flex w-14 flex-col border-r border-noche/10 bg-papel text-noche dark:border-white/10 dark:bg-noche dark:text-papel"
        >
          {homeToggle(false)}
          {itemList(false, () => setOpen(false))}
        </nav>

        {/* Cajón sobre overlay suave — el contenido detrás NO se comprime */}
        {expanded && (
          <>
            <div
              aria-hidden
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menú de la app"
              className="fixed inset-y-0 left-0 z-[70] flex w-72 max-w-[85vw] flex-col border-r border-noche/10 bg-papel text-noche shadow-2xl dark:border-white/10 dark:bg-noche dark:text-papel"
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-noche/10 px-4 dark:border-white/10">
                <span className="font-display text-[10px] font-extrabold uppercase tracking-[0.25em] text-naranja dark:text-gold">Menú de la app</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-expanded={expanded}
                  aria-controls="nexo-app-rail-items"
                  aria-label="Cerrar el menú"
                  title="Contraer menú"
                  className="rounded-xl border border-noche/15 p-2.5 text-noche/80 outline-none transition hover:border-gold hover:text-naranja focus-visible:ring-2 focus-visible:ring-gold dark:border-white/15 dark:text-papel/80 dark:hover:text-gold"
                >
                  <X size={18} aria-hidden />
                </button>
              </div>
              {homeToggle(true)}
              {itemList(true, () => setOpen(false))}
            </div>
          </>
        )}
      </>
    )
  }

  // ════════ RIEL INLINE (≥1024px): app (Home toggle, sin logo) o PC/Laptop/TV (v6.1) ════════
  return (
    <nav
      id="nexo-app-rail"
      aria-label={appMode ? 'Navegación de la app' : 'Navegación principal de la red'}
      style={{ width: expanded ? 224 : 56 }}
      className="fixed inset-y-0 left-0 z-40 flex flex-col overflow-hidden border-r border-noche/10 bg-papel text-noche transition-[width] duration-300 dark:border-white/10 dark:bg-noche dark:text-papel"
    >
      {appMode ? homeToggle(expanded) : brand(expanded)}
      {itemList(expanded)}
      {!appMode && toggleButton(expanded)}
    </nav>
  )
}
