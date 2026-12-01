'use client'
// ── Experiencia exclusiva en modo app instalada (PWA standalone) ─
// Cubre la landing web con una pantalla de inicio tipo app:
// · Sin sesión: selector de acceso por rol (Usuario / Aliado / Admin).
// · Con sesión: vista personalizada (seguidas, ofertas recientes, accesos).
// Nunca se muestra en el navegador; el usuario puede volver a "modo web".
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ShoppingBag, Store, Shield, Sparkles, User, UserPlus, LogIn, ArrowRight, Tag, Briefcase, Heart,
  BellRing, LayoutGrid, Loader2, Globe, ChevronRight, Ticket, Share2, RefreshCw,
} from 'lucide-react'
import { useDeviceExperience } from '@/components/use-device-experience'
import { StoreMonogram } from '@/components/store-monogram'
import { ShareAppButton } from '@/components/share-app-button'
import { GoogleButton } from '@/components/google-button'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import { fetchAnnouncements, isRecent } from '@/lib/feed'
import { SEED_STORES } from '@/features/stores/seed-data'
import { enterGuestMode, isGuestMode, GUEST_EVENT } from '@/lib/guest-mode'
import type { StoreAnnouncement } from '@/types'

export function StandaloneHome() {
  const experience = useDeviceExperience()
  const standalone = experience === 'app_installed'
  const [checked, setChecked] = useState(false)
  const [guest, setGuest] = useState(true)
  const [email, setEmail] = useState<string | null>(null)
  const [following, setFollowing] = useState<{ slug: string; name: string; city: string; logoColor: string; logoUrl?: string | null }[]>([])
  const [ofertas, setOfertas] = useState<StoreAnnouncement[]>([])
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<'usuario' | 'aliado' | 'admin'>('usuario')
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const loadSessionData = useCallback(async () => {
    const sb = isSupabaseConfigured ? getSupabaseBrowser() : null
    if (!sb) { setLoading(false); return }
    try {
      const { data } = await sb.auth.getSession()
      const user = data.session?.user ?? null
      setEmail(user?.email ?? null)
      if (user) {
        const [{ data: rows }, feed] = await Promise.all([
          sb.from('store_followers').select('store_slug').eq('user_id', user.id).order('created_at', { ascending: false }).limit(6),
          fetchAnnouncements(),
        ])
        const slugs = (rows ?? []).map((r) => String(r.store_slug))
        setFollowing(
          slugs.map((slug) => {
            const s = SEED_STORES.find((st) => st.slug === slug)
            return s ? { slug, name: s.name, city: s.city, logoColor: s.logoColor, logoUrl: s.logoUrl ?? null } : null
          }).filter((v): v is NonNullable<typeof v> => v !== null),
        )
        setOfertas(feed.items.filter((a) => isRecent(a.publishedAt)).slice(0, 3))
      }
    } catch (err) {
      console.warn('Standalone home:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Modo invitado solo en sessionStorage (nunca localStorage/cookies): al
    // cerrar y reabrir la app, el modo invitado termina solo.
    try { window.localStorage.removeItem('nexo:guest-continue') } catch { /* opcional */ }
    setGuest(isGuestMode())
    setChecked(true)
    const sync = () => setGuest(isGuestMode())
    window.addEventListener(GUEST_EVENT, sync)
    return () => window.removeEventListener(GUEST_EVENT, sync)
  }, [])

  useEffect(() => { if (checked) void loadSessionData() }, [checked, loadSessionData])

  const continueAsGuest = () => {
    enterGuestMode() // sessionStorage únicamente: al cerrar la app, vuelve el acceso
    setGuest(true)
  }

  // Deslizar hacia abajo al inicio de la pantalla → recarga el contenido (pull-to-refresh)
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    let startY = 0
    let tracking = false
    let latestPull = 0

    const onStart = (e: TouchEvent) => {
      if (el.scrollTop > 0) { tracking = false; return }
      startY = e.touches[0].clientY
      tracking = true
    }
    const onMove = (e: TouchEvent) => {
      if (!tracking) return
      const dy = e.touches[0].clientY - startY
      if (dy > 0 && el.scrollTop <= 0) {
        e.preventDefault() // evita el efecto rebote del contenedor; mostramos nuestro indicador
        latestPull = Math.min(Math.round(dy * 0.55), 110)
        setPull(latestPull)
      } else {
        latestPull = 0
        setPull(0)
      }
    }
    const onEnd = () => {
      if (!tracking) return
      tracking = false
      if (latestPull >= 72) {
        setRefreshing(true)
        window.setTimeout(() => window.location.reload(), 420)
      } else {
        setPull(0)
      }
    }

    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onEnd)
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
    }
  }, [standalone, checked, guest])

  if (!standalone || !checked || guest) return null

  return (
    <div ref={scrollRef} role="main" aria-label="Inicio de Nexo Tiendas en modo app" className="fixed inset-y-0 right-0 z-40 overflow-y-auto bg-noche text-papel" style={{ left: 0, overscrollBehaviorY: 'contain' }}>
      {/* Indicador de pull-to-refresh */}
      <div aria-hidden="true" style={{ height: refreshing ? 56 : pull, opacity: refreshing || pull > 24 ? 1 : 0 }} className="pointer-events-none sticky top-0 z-20 flex items-center justify-center bg-noche transition-[height,opacity] duration-150">
        <RefreshCw size={22} style={{ transform: `rotate(${Math.min(pull * 2.4, 260)}deg)` }} className={refreshing ? 'ptr-spinner text-gold' : 'text-gold'} />
      </div>
      {/* Barra superior de la app */}
      <div className="sticky top-0 z-10 border-b border-white/10 bg-noche/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-lockup.png" alt="Nexo Tiendas — logotipo oficial" width={1202} height={646} className="brand-lockup h-9 w-auto shrink-0" />
            <p className="hidden text-[9px] font-bold uppercase leading-tight tracking-[0.25em] text-gold min-[380px]:block">Modo app</p>
          </div>
          <button type="button" onClick={continueAsGuest} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-2 text-[10px] font-bold text-papel/75 transition hover:text-white" title="Ver el sitio web completo">
            <Globe size={13} aria-hidden /> Sitio web
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center"><Loader2 size={32} className="animate-spin text-gold" aria-label="Cargando tu inicio" /></div>
        ) : email ? (
          /* ════════ VISTA PERSONALIZADA (con sesión) ════════ */
          <>
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gold"><Sparkles size={11} aria-hidden /> Bienvenido de nuevo</p>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Qué te trae hoy?</h1>
            <p className="mt-1 truncate text-xs font-semibold text-papel/60">{email}</p>

            {/* Accesos rápidos */}
            <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {[
                { href: '/ofertas', label: 'Ofertas', Icon: Tag },
                { href: '/?cupones=1#explorar', label: 'Cupones', Icon: Ticket, onClick: continueAsGuest },
                { href: '/trabajos', label: 'Empleos', Icon: Briefcase },
                { href: '/favoritos', label: 'Favoritos', Icon: Heart },
                { href: '/cuenta', label: 'Mi cuenta', Icon: User },
                { href: '/cuenta', label: 'Alertas', Icon: BellRing },
                { href: '/#explorar', label: 'Catálogo', Icon: LayoutGrid, onClick: continueAsGuest },
              ].map(({ href, label, Icon, onClick }) => (
                <Link key={label} href={href} onClick={onClick} className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-2 py-4 text-center transition hover:border-gold/40 hover:bg-white/10">
                  <Icon size={22} className="text-gold" aria-hidden />
                  <span className="text-[10px] font-bold uppercase tracking-wide text-papel/85">{label}</span>
                </Link>
              ))}
            </div>

            {/* Tiendas que sigues */}
            <section className="mt-6" aria-labelledby="seguidas-title">
              <div className="flex items-center justify-between">
                <h2 id="seguidas-title" className="font-display text-xs font-extrabold uppercase tracking-[0.25em] text-papel/60">Tiendas que sigues</h2>
                <Link href="/favoritos" className="text-[11px] font-bold text-gold hover:opacity-80">Ver todas →</Link>
              </div>
              {following.length === 0 ? (
                <p className="mt-2 rounded-2xl border border-dashed border-white/15 px-4 py-5 text-center text-[11px] leading-relaxed text-papel/55">Aún no sigues a ninguna tienda. Toca <BellRing size={11} className="inline" aria-hidden /> <b>Seguir</b> en cualquier ficha y aquí verás sus avisos y promociones al instante.</p>
              ) : (
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {following.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/tienda/${s.slug}`} className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-3 transition hover:border-gold/40">
                        <StoreMonogram name={s.name} color={s.logoColor} logoUrl={s.logoUrl} size={40} />
                        <span className="min-w-0"><span className="block truncate text-[11px] font-bold text-white">{s.name}</span><span className="block truncate text-[9px] text-papel/55">{s.city}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Ofertas recientes */}
            <section className="mt-6" aria-labelledby="ofertas-title">
              <div className="flex items-center justify-between">
                <h2 id="ofertas-title" className="font-display text-xs font-extrabold uppercase tracking-[0.25em] text-papel/60">Ofertas recientes</h2>
                <Link href="/ofertas" className="text-[11px] font-bold text-gold hover:opacity-80">Ver todas →</Link>
              </div>
              {ofertas.length === 0 ? (
                <p className="mt-2 rounded-2xl border border-dashed border-white/15 px-4 py-5 text-center text-[11px] text-papel/55">Las promociones nuevas aparecerán aquí. Sigue a tus tiendas para no perderte ninguna.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {ofertas.map((a) => (
                    <li key={a.id}>
                      <Link href="/ofertas" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 transition hover:border-gold/40">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">{a.type === 'prize' ? <Sparkles size={18} aria-hidden /> : <Tag size={18} aria-hidden />}</span>
                        <span className="min-w-0"><span className="block truncate text-[11px] font-bold text-white">{a.title}</span><span className="block truncate text-[9px] text-papel/55">{a.storeName}</span></span>
                        <ChevronRight size={16} className="ml-auto shrink-0 text-papel/40" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Comparte nuestra app (nunca CTA de instalación en modo app) */}
            <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-gold/5 p-4 sm:flex-row">
              <p className="flex items-center gap-2 text-center text-[11px] font-semibold text-papel/75 sm:text-left"><Share2 size={16} className="shrink-0 text-gold" aria-hidden /> ¿Te está sirviendo? Compártela con tu gente.</p>
              <ShareAppButton className="shrink-0" label="Compartir" />
            </div>
          </>
        ) : (
          /* ════════ SELECTOR DE ACCESO POR ROL (sin sesión) ════════ */
          <>
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gold"><ShoppingBag size={11} aria-hidden /> La red del comercio local</p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-white">Tu comercio favorito,<br /><span className="text-gold">siempre a un toque.</span></h1>
            <p className="mt-2 text-sm text-papel/75">Inicia sesión con tu rol o continúa explorando. La pantalla de acceso aparece primero; puedes saltarla cuando quieras.</p>

            <GoogleButton redirectTo="/" className="mt-4" />

            {/* Pestañas de rol */}
            <div role="tablist" aria-label="Elige tu rol" className="mt-4 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
              {[
                { id: 'usuario' as const, label: 'Usuario', Icon: ShoppingBag },
                { id: 'aliado' as const, label: 'Aliado / Tienda', Icon: Store },
                { id: 'admin' as const, label: 'Administrador', Icon: Shield },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={role === id}
                  onClick={() => setRole(id)}
                  className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 font-display text-[10px] font-extrabold uppercase leading-tight tracking-wide transition sm:flex-row sm:gap-2 sm:text-[11px] ${role === id ? 'bg-gold text-noche shadow' : 'text-papel/70 hover:text-white'}`}
                >
                  <Icon size={15} aria-hidden className="shrink-0" />
                  <span className="text-center">{label}</span>
                </button>
              ))}
            </div>

            <div className="mt-3">
              {/* ── PANEL USUARIO ─────────────────────────── */}
              {role === 'usuario' && (
              <div role="tabpanel" aria-label="Acceso de usuario" className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/8 to-transparent p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold/15 text-gold"><ShoppingBag size={22} aria-hidden /></span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-extrabold text-white">Usuario / Cliente</h2>
                    <p className="mt-0.5 text-[11px] leading-snug text-papel/65">Explora tiendas, sigue negocios, recibe alertas de ofertas y premios, guarda favoritos y encuentra trabajos.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/cuenta" className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 font-display text-[11px] font-extrabold text-noche transition hover:brightness-110"><LogIn size={13} aria-hidden /> Iniciar sesión</Link>
                      <Link href="/cuenta" className="inline-flex items-center gap-1.5 rounded-xl border border-gold/50 px-4 py-2.5 text-[11px] font-bold text-gold transition hover:bg-gold/10"><UserPlus size={13} aria-hidden /> Crear cuenta (con celular)</Link>
                      <button type="button" onClick={continueAsGuest} className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-[11px] font-bold text-white transition hover:bg-white/10">Explorar como invitado <ArrowRight size={13} aria-hidden /></button>
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* ── PANEL ALIADO / TIENDA ─────────────────── */}
              {role === 'aliado' && (
              <div role="tabpanel" aria-label="Acceso de aliado comercial" className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/8 to-transparent p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-naranja/25 text-orange-300"><Store size={22} aria-hidden /></span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-extrabold text-white">Aliado Comercial / Tienda</h2>
                    <p className="mt-0.5 text-[11px] leading-snug text-papel/65">Gestiona tu perfil, fotos de productos, promociones y sorteos de premios, y publica vacantes con fecha de cierre.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href="/publicar" className="inline-flex items-center gap-1.5 rounded-xl bg-orange-400/90 px-4 py-2.5 font-display text-[11px] font-extrabold text-noche transition hover:brightness-110"><UserPlus size={13} aria-hidden /> Registrar mi tienda (con celular)</Link>
                      <Link href="/publicar" className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-[11px] font-bold text-white transition hover:bg-white/10">Publicar mi tienda <ArrowRight size={13} aria-hidden /></Link>
                      <Link href="/cuenta" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-[11px] font-semibold text-papel/60 transition hover:text-white">Ya soy aliado →</Link>
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* ── PANEL ADMINISTRADOR ────────────────────── */}
              {role === 'admin' && (
              <div role="tabpanel" aria-label="Acceso de administrador" className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/8 to-transparent p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300"><Shield size={22} aria-hidden /></span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-extrabold text-white">Administrador</h2>
                    <p className="mt-0.5 text-[11px] leading-snug text-papel/65">Gestión protegida de la red: tiendas, verificación, anuncios y vacantes.</p>
                    <div className="mt-3">
                      <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 px-4 py-2.5 text-[11px] font-bold text-violet-300 transition hover:bg-violet-500/10"><Shield size={13} aria-hidden /> Acceso administrador</Link>
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-gold/25 bg-gold/5 p-4">
              <p className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-gold"><Share2 size={14} aria-hidden /> Comparte nuestra app</p>
              <p className="mt-1 text-[11px] leading-snug text-papel/65">Si Nexo Tiendas te sirve, pásasela a tu gente: el comercio local crece en red.</p>
              <ShareAppButton className="mt-3 w-full" label="Compartir Nexo Tiendas" />
            </div>
            <button type="button" onClick={continueAsGuest} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 py-3 text-[11px] font-bold text-papel/60 transition hover:text-white">
              Continuar explorando como invitado <ChevronRight size={14} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
