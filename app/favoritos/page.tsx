'use client'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Heart, Trash2, BellRing, BadgeCheck, MapPin, Store as StoreIcon } from 'lucide-react'
import { SEED_STORES } from '@/features/stores/seed-data'
import { useFavorites } from '@/components/favorites-context'
import { StoreCard } from '@/components/store-card'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import { StoreMonogram } from '@/components/store-monogram'

function SiguiendoSection() {
  const [slugs, setSlugs] = useState<string[] | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setSlugs([]); return }
    const sb = getSupabaseBrowser()
    if (!sb) { setSlugs([]); return }
    const { data } = await sb.auth.getSession()
    const uid = data.session?.user?.id ?? null
    setUserId(uid)
    if (!uid) { setSlugs([]); return }
    const { data: rows } = await sb.from('store_followers').select('store_slug').eq('user_id', uid).order('created_at', { ascending: false })
    setSlugs((rows ?? []).map((r) => String(r.store_slug)))
  }, [])

  useEffect(() => { void load() }, [load])

  const unfollow = async (slug: string) => {
    const sb = getSupabaseBrowser()
    if (!sb || !userId) return
    const { error } = await sb.from('store_followers').delete().eq('user_id', userId).eq('store_slug', slug)
    if (!error) setSlugs((list) => (list ?? []).filter((s) => s !== slug))
  }

  if (!isSupabaseConfigured || slugs === null || slugs.length === 0) return null
  const followed = slugs.map((slug) => SEED_STORES.find((s) => s.slug === slug)).filter((s): s is (typeof SEED_STORES)[number] => Boolean(s))
  if (followed.length === 0) return null

  return (
    <section className="mt-10" aria-labelledby="siguiendo-title">
      <h2 id="siguiendo-title" className="flex items-center gap-2 font-display text-lg font-extrabold text-noche dark:text-white"><BellRing size={19} className="text-naranja dark:text-gold" aria-hidden /> Tiendas que sigues</h2>
      <p className="mt-0.5 text-[11px] font-semibold text-noche/55 dark:text-papel/55">Recibirás sus promociones y sorteos en la campanita. Dejar de seguir no borra tus favoritos.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {followed.map((s) => (
          <li key={s.id} className="card flex items-center gap-3 p-4">
            <StoreMonogram name={s.name} color={s.logoColor} logoUrl={s.logoUrl} size={52} />
            <div className="min-w-0 flex-1">
              <Link href={`/tienda/${s.slug}`} className="flex items-center gap-1.5 font-display text-sm font-bold text-noche hover:underline dark:text-white">
                <span className="truncate">{s.name}</span>
                {s.verified && <BadgeCheck size={14} className="shrink-0 text-emerald-500" aria-label="Verificada" />}
              </Link>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-noche/55 dark:text-papel/55"><MapPin size={10} aria-hidden />{s.city}, {s.state}</p>
              <button type="button" onClick={() => unfollow(s.slug)} className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-red-500 underline underline-offset-2 hover:brightness-110"><StoreIcon size={10} aria-hidden /> Dejar de seguir</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function FavoritosPage() {
  const { favorites, removeFavorite, hydrated } = useFavorites()
  const favorited = SEED_STORES.filter((s) => favorites.includes(s.slug))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SiguiendoSection />
      <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold">Mi cuenta</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Mis favoritos</h1>
          <p className="mt-1 text-sm text-noche/65 dark:text-papel/65">{hydrated ? `${favorited.length} ${favorited.length === 1 ? 'tienda guardada' : 'tiendas guardadas'} en este dispositivo` : 'Cargando…'}</p>
        </div>
        {favorited.length > 0 && (
          <button type="button" onClick={() => favorites.forEach(removeFavorite)} className="inline-flex items-center gap-2 text-xs font-bold text-red-500 underline underline-offset-4 hover:brightness-110">
            <Trash2 size={14} aria-hidden /> Vaciar favoritos
          </button>
        )}
      </div>

      {hydrated && favorited.length === 0 ? (
        <div role="status" className="card mt-8 flex flex-col items-center gap-4 px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10"><Heart size={30} className="text-red-400" aria-hidden /></span>
          <div>
            <p className="font-display text-lg font-bold text-noche dark:text-white">Aún no guardas tiendas</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-noche/65 dark:text-papel/65">Toca el corazón en cualquier tienda y aparecerá aquí, aunque cierres la app.</p>
          </div>
          <Link href="/#explorar" className="btn-gold">Explorar la red</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favorited.map((s) => <StoreCard key={s.id} store={s} />)}
        </div>
      )}
    </div>
  )
}
