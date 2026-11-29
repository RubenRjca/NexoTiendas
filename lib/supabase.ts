// ── Cliente Supabase OPCIONAL (arquitectura lista para activar) ──
// Si faltan variables públicas, la app funciona igual en modo invitado
// (favoritos/historial locales) y /cuenta muestra cómo activar cuentas.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

let browserClient: SupabaseClient | null = null

/** Cliente de navegador (singleton). Solo ANON KEY — nunca service role. */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null
  if (!browserClient) {
    browserClient = createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true, // sesión la gestiona supabase-js (token en memoria/cookie gestionada por el SDK, no manual)
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }
  return browserClient
}
