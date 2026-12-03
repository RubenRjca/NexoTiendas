'use client'
// ── Galería híbrida: semilla estática + fotos en vivo de store_photos ──
// La ficha pública es SSG (semilla). Las fotos que el admin sube en
// /admin se leen en cliente (anon key, RLS lectura pública) y reemplazan
// las semilla cuando existen. Si Supabase no está o falla, se muestra la
// galería semilla.
import { useEffect, useState } from 'react'
import { getSupabaseBrowser, isSupabaseConfigured } from '@/lib/supabase'
import { StoreGallery } from '@/components/store-gallery'
import type { Plan, StorePhoto } from '@/types'

export function StoreGalleryLive({
  slug,
  plan,
  seedPhotos,
}: {
  slug: string
  plan: Plan
  seedPhotos: StorePhoto[]
}) {
  const [photos, setPhotos] = useState<StorePhoto[]>(seedPhotos)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!isSupabaseConfigured) return
      const sb = getSupabaseBrowser()
      if (!sb) return
      try {
        const { data: storeRow } = await sb
          .from('stores')
          .select('id')
          .eq('slug', slug)
          .maybeSingle()
        if (!storeRow?.id) return
        const { data, error } = await sb
          .from('store_photos')
          .select('id, url, alt, sort_order')
          .eq('store_id', storeRow.id)
          .order('sort_order')
          .order('created_at')
        if (error || !data || cancelled) return
        if (data.length > 0) {
          setPhotos(data.map((r) => ({ id: String(r.id), url: String(r.url), alt: String(r.alt ?? '') })))
        }
      } catch {
        // silencioso: se conserva la galería semilla
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [slug])

  if (photos.length === 0) return null
  return <StoreGallery photos={photos} plan={plan} />
}
