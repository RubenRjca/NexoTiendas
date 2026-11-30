'use client'
// ── Seguir / Siguiendo (distinto de Favoritos: recibirás sus avisos) ─
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BellRing, BellOff, Loader2, Users } from 'lucide-react'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'

export function FollowButton({ slug, initialFollowers }: { slug: string; initialFollowers?: number }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [following, setFollowing] = useState(false)
  const [count, setCount] = useState<number>(initialFollowers ?? 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const sb = getSupabaseBrowser()
    if (!sb) { setReady(true); return }
    const [{ data: sessionData }, { data: counts }] = await Promise.all([
      sb.auth.getSession(),
      sb.from('store_follower_counts').select('followers').eq('store_slug', slug).maybeSingle(),
    ])
    const uid = sessionData.session?.user?.id ?? null
    setUserId(uid)
    if (counts?.followers !== undefined && counts?.followers !== null) setCount(Number(counts.followers))
    if (uid) {
      const { data } = await sb.from('store_followers').select('store_slug').eq('user_id', uid).eq('store_slug', slug).maybeSingle()
      setFollowing(Boolean(data))
    }
    setReady(true)
  }, [slug])

  useEffect(() => { void refresh() }, [refresh])

  const toggle = async () => {
    setError(null)
    const sb = getSupabaseBrowser()
    if (!sb || !userId) { router.push('/cuenta'); return }
    setBusy(true)
    try {
      if (following) {
        const { error: err } = await sb.from('store_followers').delete().eq('user_id', userId).eq('store_slug', slug)
        if (err) throw err
        setFollowing(false)
        setCount((c) => Math.max(0, c - 1))
      } else {
        const { error: err } = await sb.from('store_followers').insert({ user_id: userId, store_slug: slug })
        if (err) throw err
        setFollowing(true)
        setCount((c) => c + 1)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <button type="button" onClick={() => router.push('/cuenta')} className="btn-ghost !px-4 !py-2 text-xs" title="Activa tu cuenta para seguir este negocio">
        <BellRing size={15} aria-hidden /> Seguir{count > 0 ? ` · ${count}` : ''}
      </button>
    )
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy || !ready}
        aria-pressed={following}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 font-display text-xs font-bold transition active:scale-[0.97] ${following ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/20 text-noche hover:border-gold hover:text-naranja dark:border-white/20 dark:text-papel dark:hover:text-gold'}`}
      >
        {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : following ? <BellRing size={15} aria-hidden /> : <BellOff size={15} aria-hidden />}
        {following ? 'Siguiendo' : 'Seguir'}
        {count > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-noche/5 px-2 py-0.5 text-[10px] font-extrabold dark:bg-white/10"><Users size={10} aria-hidden />{count}</span>
        )}
      </button>
      {error && <span role="alert" className="text-[10px] font-semibold text-red-500">{error}</span>}
    </span>
  )
}
