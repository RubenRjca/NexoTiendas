'use client'
// ── Bandeja de Notificaciones (campanita dedicada) ────────────────
// La campanita abre ÚNICAMENTE este panel — nunca la pantalla de Mi cuenta.
// Mi cuenta vive exclusivamente en Configuración / Cuenta (y barra inferior).
//
// Dos secciones (pestañas):
//   1) Nexo Tiendas (Plataforma): avisos oficiales — lanzamientos, novedades,
//      saludos festivos, avisos para usuarios y aliados comerciales.
//      Fuente: tabla pública platform_announcements + user_notifications(kind=system).
//   2) De tus Comercios Favoritos: novedades en vivo de tiendas que sigues
//      (store_followers) o tienes en favoritos (favorites): promociones,
//      sorteos/premios, cupones, empleos y sus avisos directos
//      (user_notifications(kind=announcement)).
// Leídas/no leídas: user_notifications por read_at; el resto vía
// localStorage (nexo:notif-read-v1) como respaldo honesto.
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell, CheckCheck, Loader2, Megaphone, Gift, Ticket, Briefcase, Info, Rocket, Heart, X, ShoppingBag,
} from 'lucide-react'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import { SEED_STORES } from '@/features/stores/seed-data'

type Tab = 'platform' | 'favorites'
type NbKind = 'system' | 'announcement' | 'promo' | 'prize' | 'coupon' | 'job'

interface NbItem {
  id: string
  tab: Tab
  kind: NbKind
  title: string
  body: string
  link: string
  storeName?: string
  createdAt: string
  read: boolean
  dbId?: string
}

const LOCAL_READ_KEY = 'nexo:notif-read-v1'

function readLocalSet(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_READ_KEY) ?? '[]') as unknown
    return new Set(Array.isArray(parsed) ? parsed.map(String) : [])
  } catch {
    return new Set()
  }
}

function addLocalRead(ids: string[]) {
  if (typeof window === 'undefined' || ids.length === 0) return
  try {
    const set = readLocalSet()
    ids.forEach((id) => set.add(id))
    window.localStorage.setItem(LOCAL_READ_KEY, JSON.stringify([...set].slice(-300)))
  } catch {
    /* sin storage: no pasa nada, el estado vive en memoria */
  }
}

function storeNameOf(slug: string): string {
  return SEED_STORES.find((s) => s.slug === slug)?.name ?? slug
}

function timeAgo(iso: string): string {
  const diff = Date.now() - Date.parse(iso)
  if (!Number.isFinite(diff) || diff < 0) return ''
  const min = Math.floor(diff / 60_000)
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `hace ${h} h`
  const days = Math.floor(h / 24)
  return days === 1 ? 'hace 1 día' : `hace ${days} días`
}

const KIND_META: Record<NbKind, { Icon: typeof Bell; chip: string }> = {
  system:       { Icon: Rocket,    chip: 'bg-violet-500/15 text-violet-400' },
  announcement: { Icon: Megaphone, chip: 'bg-sky-500/15 text-sky-400' },
  promo:        { Icon: Megaphone, chip: 'bg-gold/15 text-naranja dark:text-gold' },
  prize:        { Icon: Gift,      chip: 'bg-pink-500/15 text-pink-400' },
  coupon:       { Icon: Ticket,    chip: 'bg-emerald-500/15 text-emerald-400' },
  job:          { Icon: Briefcase, chip: 'bg-sky-500/15 text-sky-400' },
}

export function NotificationsBell() {
  const [ready, setReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<Tab>('platform')
  const [items, setItems] = useState<NbItem[]>([])
  const [followedCount, setFollowedCount] = useState<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    const now = new Date().toISOString()
    if (!isSupabaseConfigured) {
      setItems([]); setUserId(null); setFollowedCount(null); setReady(true); return
    }
    const sb = getSupabaseBrowser()
    if (!sb) {
      setItems([]); setUserId(null); setFollowedCount(null); setReady(true); return
    }
    const { data: sessionData } = await sb.auth.getSession()
    const uid = sessionData.session?.user?.id ?? null
    setUserId(uid)

    const localRead = readLocalSet()
    const found: NbItem[] = []
    const tasks: Promise<void>[] = []

    // ── 1) Plataforma: avisos oficiales (lectura pública de vigentes) ──
    tasks.push((async () => {
      const { data, error } = await sb
        .from('platform_announcements')
        .select('id, audience, title, body, link, published_at')
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order('published_at', { ascending: false })
        .limit(12)
      if (error || !data) return // tabla aún no existe: estado vacío honesto
      for (const r of data) {
        const id = `platform-${String(r.id)}`
        found.push({
          id, tab: 'platform', kind: 'system',
          title: String(r.title), body: String(r.body ?? ''), link: String(r.link ?? '/'),
          createdAt: String(r.published_at), read: localRead.has(id),
        })
      }
    })())

    if (uid) {
      // ── 1b) Avisos de plataforma dirigidos al usuario (kind=system) ──
      tasks.push((async () => {
        const { data, error } = await sb
          .from('user_notifications')
          .select('id, kind, title, body, link, read_at, created_at')
          .eq('user_id', uid)
          .eq('kind', 'system')
          .order('created_at', { ascending: false })
          .limit(8)
        if (error || !data) return
        for (const r of data) {
          found.push({
            id: `db-${String(r.id)}`, tab: 'platform', kind: 'system',
            title: String(r.title), body: String(r.body ?? ''), link: String(r.link ?? '/'),
            createdAt: String(r.created_at), read: Boolean(r.read_at), dbId: String(r.id),
          })
        }
      })())

      // ── 2) Comercios favoritos: sigue ∪ favoritos ──
      tasks.push((async () => {
        const [{ data: favRows }, { data: followRows }] = await Promise.all([
          sb.from('favorites').select('slug').eq('user_id', uid),
          sb.from('store_followers').select('store_slug').eq('user_id', uid),
        ])
        const slugs = [...new Set([
          ...(favRows ?? []).map((r) => String(r.slug)),
          ...(followRows ?? []).map((r) => String(r.store_slug)),
        ])].slice(0, 40)
        setFollowedCount(slugs.length)
        if (slugs.length === 0) return

        const [annRes, jobRes, couponRes] = await Promise.all([
          sb.from('store_announcements')
            .select('id, store_slug, type, title, description, published_at')
            .in('store_slug', slugs)
            .gt('expires_at', now)
            .order('published_at', { ascending: false })
            .limit(8),
          sb.from('job_postings')
            .select('id, store_slug, title, city, published_at')
            .eq('status', 'active')
            .in('store_slug', slugs)
            .gt('expires_at', now)
            .order('published_at', { ascending: false })
            .limit(5),
          sb.from('store_coupons')
            .select('id, store_slug, title, created_at')
            .eq('active', true)
            .in('store_slug', slugs)
            .gt('expires_at', now)
            .order('created_at', { ascending: false })
            .limit(5),
        ])
        // Avisos personales de las tiendas seguidas (llegan por la campanita)
        const { data: personal } = await sb
          .from('user_notifications')
          .select('id, kind, title, body, link, read_at, created_at')
          .eq('user_id', uid)
          .eq('kind', 'announcement')
          .order('created_at', { ascending: false })
          .limit(10)

        for (const r of personal ?? []) {
          found.push({
            id: `db-${String(r.id)}`, tab: 'favorites', kind: 'announcement',
            title: String(r.title), body: String(r.body ?? ''), link: String(r.link ?? '/ofertas'),
            createdAt: String(r.created_at), read: Boolean(r.read_at), dbId: String(r.id),
          })
        }
        for (const r of annRes.data ?? []) {
          const id = `ann-${String(r.id)}`
          const store = storeNameOf(String(r.store_slug))
          found.push({
            id, tab: 'favorites', kind: r.type === 'prize' ? 'prize' : 'promo',
            title: String(r.title),
            body: `${store}${r.description ? ` · ${String(r.description)}` : ''}`,
            link: '/ofertas', storeName: store,
            createdAt: String(r.published_at), read: localRead.has(id),
          })
        }
        for (const r of jobRes.data ?? []) {
          const id = `job-${String(r.id)}`
          const store = storeNameOf(String(r.store_slug))
          found.push({
            id, tab: 'favorites', kind: 'job',
            title: String(r.title),
            body: `${store}${r.city ? ` · Plaza en ${String(r.city)}` : ''}`,
            link: '/trabajos', storeName: store,
            createdAt: String(r.published_at), read: localRead.has(id),
          })
        }
        for (const r of couponRes.data ?? []) {
          const id = `cpn-${String(r.id)}`
          const store = storeNameOf(String(r.store_slug))
          found.push({
            id, tab: 'favorites', kind: 'coupon',
            title: String(r.title),
            body: `${store} · Cupón activo`,
            link: `/tienda/${String(r.store_slug)}`, storeName: store,
            createdAt: String(r.created_at), read: localRead.has(id),
          })
        }
      })())
    } else {
      setFollowedCount(null)
    }

    await Promise.allSettled(tasks)
    found.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    setItems(found.slice(0, 40))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) { setReady(true); return }
    void load()
    const onFocus = () => void load()
    const t = window.setInterval(onFocus, 60_000)
    window.addEventListener('focus', onFocus)
    return () => { window.clearInterval(t); window.removeEventListener('focus', onFocus) }
  }, [load])

  // Tiempo real: avisos nuevos de plataforma o de comercios recargan la bandeja.
  // Solo tablas de lectura pública (sin datos personales); las notificaciones
  // personales del usuario se sincronizan con el sondeo de 60 s + foco.
  useEffect(() => {
    if (!isSupabaseConfigured) return
    const sb = getSupabaseBrowser()
    if (!sb) return
    const channel = sb.channel('nexo-notif-feed')
    for (const table of ['platform_announcements', 'store_announcements', 'store_coupons', 'job_postings']) {
      channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table }, () => { void load() })
    }
    channel.subscribe()
    return () => { void sb.removeChannel(channel) }
  }, [load])

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  const platformItems = items.filter((i) => i.tab === 'platform')
  const favoriteItems = items.filter((i) => i.tab === 'favorites')
  const platformUnread = platformItems.filter((i) => !i.read).length
  const favUnread = favoriteItems.filter((i) => !i.read).length
  const unread = platformUnread + favUnread

  const markAll = async () => {
    setLoading(true)
    const sb = getSupabaseBrowser()
    const dbIds = items.filter((i) => !i.read && i.dbId).map((i) => String(i.dbId))
    if (sb && userId && dbIds.length > 0) {
      await sb.from('user_notifications').update({ read_at: new Date().toISOString() }).in('id', dbIds)
    }
    addLocalRead(items.filter((i) => !i.read && !i.dbId).map((i) => i.id))
    setItems((list) => list.map((i) => ({ ...i, read: true })))
    setLoading(false)
  }

  const openItem = (item: NbItem) => {
    const sb = getSupabaseBrowser()
    if (!item.read) {
      if (item.dbId && sb && userId) {
        void sb.from('user_notifications').update({ read_at: new Date().toISOString() }).eq('id', item.dbId)
      } else {
        addLocalRead([item.id])
      }
      setItems((list) => list.map((i) => (i.id === item.id ? { ...i, read: true } : i)))
    }
    setOpen(false)
    if (item.link.startsWith('/')) window.location.assign(item.link)
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); if (!open) void load() }}
        aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold min-[420px]:h-11 min-[420px]:w-11"
      >
        <Bell size={20} aria-hidden />
        {unread > 0 && (
          <span aria-hidden className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-naranja px-1.5 font-display text-[10px] font-extrabold text-white ring-2 ring-papel dark:ring-noche">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Notificaciones" className="fixed left-1/2 top-[4.5rem] z-50 w-[min(94vw,23rem)] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 overflow-hidden rounded-2xl border border-noche/15 bg-papel shadow-2xl dark:border-white/10 dark:bg-noche-800 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:translate-x-0">
          {/* Encabezado */}
          <div className="flex items-center justify-between gap-2 border-b border-noche/10 px-4 py-3 dark:border-white/10">
            <p className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-noche/80 dark:text-papel/80">
              <Bell size={13} aria-hidden /> Notificaciones
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={markAll} disabled={unread === 0 || loading} className="flex items-center gap-1.5 text-[11px] font-bold text-naranja transition hover:opacity-80 disabled:opacity-40 dark:text-gold">
                {loading ? <Loader2 size={12} className="animate-spin" aria-hidden /> : <CheckCheck size={13} aria-hidden />} Marcar todas
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar notificaciones" className="rounded-lg p-1.5 text-noche/50 transition hover:bg-noche/5 dark:text-papel/50 dark:hover:bg-white/5">
                <X size={15} aria-hidden />
              </button>
            </div>
          </div>

          {/* Pestañas */}
          <div role="tablist" aria-label="Secciones de notificaciones" className="grid grid-cols-2 gap-1 border-b border-noche/10 bg-noche/[0.04] p-1.5 dark:border-white/10 dark:bg-white/[0.04]">
            {([
              { id: 'platform' as Tab, label: 'Nexo Tiendas', sub: 'Plataforma', Icon: Rocket, count: platformUnread },
              { id: 'favorites' as Tab, label: 'Tus Favoritos', sub: 'Comercios que sigues', Icon: Heart, count: favUnread },
            ]).map(({ id, label, sub, Icon, count }) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`relative flex min-h-11 flex-col items-center justify-center rounded-xl px-2 py-1.5 transition ${tab === id ? 'bg-noche text-gold shadow dark:bg-gold dark:text-noche' : 'text-noche/65 hover:text-noche dark:text-papel/65 dark:hover:text-white'}`}
              >
                <span className="flex items-center gap-1.5 font-display text-[11px] font-extrabold"><Icon size={13} aria-hidden /> {label}</span>
                <span className="text-[8px] font-bold uppercase tracking-widest opacity-75">{sub}</span>
                {count > 0 && <span aria-label={`${count} sin leer`} className="absolute right-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-naranja px-1 text-[9px] font-extrabold text-white">{count > 9 ? '9+' : count}</span>}
              </button>
            ))}
          </div>

          {/* Lista */}
          {!ready ? (
            <div className="flex h-40 items-center justify-center"><Loader2 size={26} className="animate-spin text-naranja dark:text-gold" aria-label="Cargando notificaciones" /></div>
          ) : (
            <ul className="max-h-96 divide-y divide-noche/5 overflow-y-auto dark:divide-white/5">
              {(tab === 'platform' ? platformItems : favoriteItems).length === 0 ? (
                <li className="px-5 py-7 text-center">
                  {tab === 'platform' ? (
                    <>
                      <Rocket size={28} className="mx-auto text-noche/30 dark:text-papel/30" aria-hidden />
                      <p className="mt-2 font-display text-xs font-extrabold text-noche dark:text-white">Aún no hay avisos de Nexo Tiendas</p>
                      <p className="mt-1 text-[11px] leading-snug text-noche/55 dark:text-papel/55">Lanzamientos, novedades y saludos especiales de la plataforma aparecerán aquí.</p>
                    </>
                  ) : !userId ? (
                    <>
                      <ShoppingBag size={28} className="mx-auto text-noche/30 dark:text-papel/30" aria-hidden />
                      <p className="mt-2 font-display text-xs font-extrabold text-noche dark:text-white">Conecta tu cuenta para seguir a tus comercios</p>
                      <p className="mt-1 text-[11px] leading-snug text-noche/55 dark:text-papel/55">Al iniciar sesión, verás aquí en tiempo real las promociones, cupones, empleos y sorteos de las tiendas que sigues.</p>
                    </>
                  ) : (followedCount ?? 0) === 0 ? (
                    <>
                      <Heart size={28} className="mx-auto text-noche/30 dark:text-papel/30" aria-hidden />
                      <p className="mt-2 font-display text-xs font-extrabold text-noche dark:text-white">Aún no sigues ni tienes favoritos</p>
                      <p className="mt-1 text-[11px] leading-snug text-noche/55 dark:text-papel/55">En cualquier tienda toca “Seguir” o guárdala en favoritos: aquí recibirás sus ofertas, cupones, empleos y premios apenas los publiquen.</p>
                      <a href="/" className="btn-gold mt-3 !px-4 !py-2 text-[11px]">Explorar tiendas</a>
                    </>
                  ) : (
                    <>
                      <Info size={28} className="mx-auto text-noche/30 dark:text-papel/30" aria-hidden />
                      <p className="mt-2 font-display text-xs font-extrabold text-noche dark:text-white">Sin novedades de tus comercios</p>
                      <p className="mt-1 text-[11px] leading-snug text-noche/55 dark:text-papel/55">Sigues a {followedCount} {followedCount === 1 ? 'tienda' : 'tiendas'} y aún no han publicado nada nuevo. Te avisamos apenas lo hagan.</p>
                    </>
                  )}
                </li>
              ) : (
                (tab === 'platform' ? platformItems : favoriteItems).map((n) => {
                  const meta = KIND_META[n.kind]
                  const Icon = meta.Icon
                  return (
                    <li key={n.id}>
                      <button type="button" onClick={() => openItem(n)} className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-noche/5 dark:hover:bg-white/5">
                        <span aria-hidden className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.chip}`}>
                          <Icon size={17} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className={`break-words text-xs font-bold leading-snug ${n.read ? 'text-noche/60 dark:text-papel/60' : 'text-noche dark:text-white'}`}>{n.title}</span>
                            <span aria-hidden className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-noche/15 dark:bg-white/15' : 'bg-naranja dark:bg-gold'}`} />
                          </span>
                          {n.body && <span className="mt-0.5 line-clamp-2 break-words text-[11px] leading-snug text-noche/60 dark:text-papel/60">{n.body}</span>}
                          <span className="mt-1 block text-[9px] font-bold uppercase tracking-widest text-noche/40 dark:text-papel/40">{n.storeName ? `${n.storeName} · ` : ''}{timeAgo(n.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          )}

          {/* Pie: sin enlaces a Mi cuenta */}
          <div className="border-t border-noche/10 px-4 py-2 text-center text-[9px] font-semibold uppercase tracking-widest text-noche/40 dark:border-white/10 dark:text-papel/40">
            Avisos de plataforma y de tus tiendas favoritas
          </div>
        </div>
      )}
    </div>
  )
}
