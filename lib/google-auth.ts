// ── Continuar con Google (estructura lista para conectar) ──────────
// El botón ya está en la UI. Para activarlo de verdad:
//   1) En Supabase → Authentication → Providers → Google, activa el proveedor
//      y pega Client ID / Secret de Google Cloud.
//   2) En Google Cloud → OAuth consent screen + credenciales, agrega la URL
//      de redirección que Supabase muestra (https://<project>.supabase.co/auth/v1/callback).
//   3) En Supabase → Authentication → URL Configuration, agrega la URL de la app.
// Mientras no se active, el botón responde con un aviso honesto (nunca simula éxito).
import { isSupabaseConfigured, getSupabaseBrowser } from './supabase'

/** Lanza el flujo OAuth de Google. Devuelve null si redirigió (o no hay error inminente),
 *  o un mensaje de error legible para mostrar en pantalla. */
export async function signInWithGoogle(redirectPath = '/'): Promise<string | null> {
  if (!isSupabaseConfigured) {
    return 'Continuar con Google se activará cuando se conecte el proveedor en Supabase (estructura lista).'
  }
  const sb = getSupabaseBrowser()
  if (!sb) {
    return 'No pudimos iniciar Google. Revisa la conexión e inténtalo de nuevo.'
  }
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${origin}${redirectPath}` },
    })
    if (error) {
      return `Continuar con Google aún no está activado (falta conectar el proveedor). Detalle: ${error.message}`
    }
    return null // navegación a Google en curso
  } catch (err) {
    return err instanceof Error ? err.message : 'No pudimos conectar con Google. Inténtalo de nuevo.'
  }
}
