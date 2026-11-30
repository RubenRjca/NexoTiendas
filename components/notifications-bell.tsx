'use client'
// ── Campanita de notificaciones (seguidores de negocios) ─────────
// Lee user_notifications del usuario autenticado (RLS: cada quien solo lo suyo).
// Sin sesión o sin Supabase: enlaza a /cuenta. Contador de no leídas +
// marcar leída/todas. Enlace directo al anuncio o a la tienda.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import type { AppNotification } from '@/types'

function timeAgo(iso: string): string {
  const diff = Date.now() - Date.parse(iso)
  if (!Number.isFinite(diff)) return ''
  const min = Math.floor(diff / 60_000)
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `hace ${h} h`
  const days = Math.floor(h / 24)
  return days === 1 ? 'hace 1 día' : `hace ${days} días`
}

export function NotificationsBell() {
  const [ready, setReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    const sb = getSupabaseBrowser()
    if (!sb) return
    const { data: sessionData } = await sb.auth.getSession()
    const uid = sessionData.session?.user?.id ?? null
    setUserId(uid)
    if (!uid) { setReady(true); setItems([]); setUnread(0); return }
    const { data, error } = await sb
      .from('user_notifications')
      .select('id, kind, title, body, link, read_at, created_at')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(12)
    if (!error && data) {
      setItems(
        data.map((n) => ({
          id: String(n.id), kind: n.kind as AppNotification['kind'], title: String(n.title),
          body: String(n.body ?? ''), link: String(n.link ?? '/'), readAt: (n.read_at as string | null) ?? null,
          createdAt: String(n.created_at),
        })),
      )
      setUnread(data.filter((n) => !n.read_at).length)
    }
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

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  if (!isSupabaseConfigured) return null
  if (ready && !userId) {
    return (
      <Link
        href="/cuenta"
        aria-label="Activa tu cuenta para recibir avisos de tus tiendas seguidas"
        title="Activa tu cuenta para recibir avisos"
        className="flex h-9 w-9 items-center justify-center rounded-xl sm:h-11 sm:w-11 border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold"
      >
        <Bell size={20} aria-hidden />
      </Link>
    )
  }

  const markAll = async () => {
    const sb = getSupabaseBrowser()
    if (!sb || !userId) return
    setLoading(true)
    const { error } = await sb.from('user_notifications').update({ read_at: new Date().toISOString() }).eq('user_id', userId).is('read_at', null)
    if (!error) {
      setItems((list) => list.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() })))
      setUnread(0)
    }
    setLoading(false)
  }

  const openItem = async (n: AppNotification) => {
    const sb = getSupabaseBrowser()
    if (sb && !n.readAt) {
      void sb.from('user_notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id)
      setItems((list) => list.map((it) => (it.id === n.id ? { ...it, readAt: new Date().toISOString() } : it)))
      setUnread((u) => Math.max(0, u - 1))
    }
    setOpen(false)
    if (n.link.startsWith('/')) window.location.assign(n.link)
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); if (!open) void load() }}
        aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl sm:h-11 sm:w-11 border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold"
      >
        <Bell size={20} aria-hidden />
        {unread > 0 && (
          <span aria-hidden className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-naranja px-1.5 font-display text-[10px] font-extrabold text-white ring-2 ring-papel dark:ring-noche">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Avisos de tus tiendas" className="absolute right-0 z-50 mt-2 w-[min(92vw,22rem)] overflow-hidden rounded-2xl border border-noche/15 bg-papel shadow-2xl dark:border-white/10 dark:bg-noche-800">
          <div className="flex items-center justify-between gap-2 border-b border-noche/10 px-4 py-3 dark:border-white/10">
            <p className="font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70">Tus avisos</p>
            <button type="button" onClick={markAll} disabled={unread === 0 || loading} className="flex items-center gap-1.5 text-[11px] font-bold text-naranja transition hover:opacity-80 disabled:opacity-40 dark:text-gold">
              {loading ? <Loader2 size={12} className="animate-spin" aria-hidden /> : <CheckCheck size={13} aria-hidden />} Marcar todas
            </button>
          </div>
          <ul className="max-h-96 divide-y divide-noche/5 overflow-y-auto dark:divide-white/5">
            {items.length === 0 && (
              <li className="px-4 py-6 text-center text-xs text-noche/60 dark:text-papel/60">
                Aún no hay avisos. Sigue a tus tiendas favoritas y entérate de sus promociones y sorteos al instante.
              </li>
            )}
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => openItem(n)} className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-noche/5 dark:hover:bg-white/5">
                  <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? 'bg-noche/15 dark:bg-white/15' : 'bg-naranja dark:bg-gold'}`} />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold leading-snug text-noche dark:text-white">{n.title}</span>
                    {n.body && <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-noche/65 dark:text-papel/65">{n.body}</span>}
                    <span className="mt-1 block text-[9px] font-bold uppercase tracking-widest text-noche/40 dark:text-papel/40">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-noche/10 px-4 py-2 dark:border-white/10">
            <Link href="/ofertas" onClick={() => setOpen(false)} className="block py-1 text-center text-[11px] font-bold text-naranja hover:opacity-80 dark:text-gold">Ver todas las ofertas y premios →</Link>
          </div>
        </div>
      )}
    </div>
  )
}
