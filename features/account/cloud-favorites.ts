// ── Sincronización opcional de favoritos con Supabase ────────────
// Requiere sesión iniciada y tabla `favorites` (ver supabase/schema.sql).
// Falla suave: ante cualquier error se conserva el estado local.
import { getSupabaseBrowser } from '@/lib/supabase'

export async function syncFavorites(userId: string, localSlugs: string[]): Promise<string[] | null> {
  const sb = getSupabaseBrowser()
  if (!sb) return null
  try {
    const { data, error } = await sb.from('favorites').select('slug').eq('user_id', userId)
    if (error) throw error
    const remote = (data ?? []).map((r) => String(r.slug))
    const merged = [...new Set([...localSlugs, ...remote])].slice(0, 500)
    const missingRemote = merged.filter((s) => !remote.includes(s))
    if (missingRemote.length > 0) {
      const { error: upsertError } = await sb
        .from('favorites')
        .upsert(missingRemote.map((slug) => ({ user_id: userId, slug })), { onConflict: 'user_id,slug' })
      if (upsertError) console.warn('No se pudieron sincronizar favoritos locales:', upsertError.message)
    }
    return merged
  } catch (err) {
    console.warn('Sincronización de favoritos no disponible:', err)
    return null
  }
}

export async function pushFavoriteChange(userId: string, slug: string, add: boolean): Promise<void> {
  const sb = getSupabaseBrowser()
  if (!sb) return
  try {
    if (add) {
      await sb.from('favorites').upsert({ user_id: userId, slug }, { onConflict: 'user_id,slug' })
    } else {
      await sb.from('favorites').delete().eq('user_id', userId).eq('slug', slug)
    }
  } catch (err) {
    console.warn('No se pudo guardar el cambio de favorito en la nube:', err)
  }
}
