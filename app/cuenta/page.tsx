'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  User, LogIn, UserPlus, LogOut, ShieldCheck, Heart, History, Mail, Lock, Loader2,
  AlertCircle, CheckCircle2, Info, Cloud,
} from 'lucide-react'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import { syncFavorites } from '@/features/account/cloud-favorites'
import { PushEnable } from '@/components/push-enable'
import { useFavorites } from '@/components/favorites-context'
import { PhoneVerification } from '@/components/phone-verification'
import { GoogleButton } from '@/components/google-button'
import { sanitizeText } from '@/lib/validation'

export default function CuentaPage() {
  const { favorites, history, replaceFavorites } = useFavorites()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)

  const configured = isSupabaseConfigured

  // Detectar sesión existente + sincronizar favoritos al entrar
  useEffect(() => {
    if (!configured) { setChecking(false); return }
    const sb = getSupabaseBrowser()
    if (!sb) { setChecking(false); return }
    sb.auth.getSession().then(({ data }) => {
      const user = data.session?.user
      setSessionEmail(user?.email ?? null)
      if (user) {
        void syncFavorites(user.id, favorites).then((merged) => { if (merged) replaceFavorites(merged) })
      }
      setChecking(false)
    })
    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user?.email ?? null)
    })
    return () => listener.subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured])

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
  const validPassword = password.length >= 8
  const canSubmit = configured && validEmail && validPassword && status !== 'sending' && (tab === 'login' || nombre.trim().length >= 2)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    const sb = getSupabaseBrowser()
    if (!sb) return
    setStatus('sending'); setMessage(null)
    try {
      if (tab === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
        if (error) throw error
        setStatus('success'); setMessage('Sesión iniciada. Tus favoritos se sincronizaron con la nube.')
      } else {
        const { error } = await sb.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { nombre: sanitizeText(nombre, 80), phone: sanitizeText(phone, 30) } },
        })
        if (error) throw error
        setStatus('success'); setMessage('Cuenta creada. Revisa tu correo para confirmar el registro (si tu proyecto lo requiere).')
      }
      const { data } = await sb.auth.getSession()
      const user = data.session?.user
      setSessionEmail(user?.email ?? null)
      if (user) {
        const merged = await syncFavorites(user.id, favorites)
        if (merged) replaceFavorites(merged)
      }
    } catch (err) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'No se pudo completar la operación. Intenta de nuevo.')
    }
  }

  const signOut = async () => {
    const sb = getSupabaseBrowser()
    await sb?.auth.signOut()
    setSessionEmail(null)
    setStatus('idle'); setMessage(null); setPassword('')
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Panel izquierdo: identidad */}
        <div className="card flex flex-col justify-center bg-noche p-8 text-papel">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/15"><User size={26} className="text-gold" aria-hidden /></span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white">Mi cuenta <span className="text-gold">Nexo</span></h1>
          <p className="mt-2 text-sm leading-relaxed text-papel/85">
            Crea tu cuenta para conservar tus tiendas favoritas y tu historial en todos tus dispositivos.
            Mientras tanto, todo funciona sin registro: tu progreso se guarda en este dispositivo.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-papel/80">
            <li className="flex items-center gap-2"><Heart size={15} className="text-red-400" aria-hidden /> Favoritos: {favorites.length} {favorites.length === 1 ? 'tienda' : 'tiendas'}</li>
            <li className="flex items-center gap-2"><History size={15} className="text-sky-300" aria-hidden /> Historial: {history.length} {history.length === 1 ? 'visita' : 'visitas'}</li>
            <li className="flex items-center gap-2"><Cloud size={15} className="text-emerald-400" aria-hidden /> Sincronización en la nube con Supabase</li>
            <li className="flex items-center gap-2"><ShieldCheck size={15} className="text-gold" aria-hidden /> Tu contraseña jamás se guarda en el navegador</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/favoritos" className="btn-ghost border-white/20 text-xs text-white hover:bg-white/10 dark:text-white">Ver favoritos</Link>
            <Link href="/historial" className="btn-ghost border-white/20 text-xs text-white hover:bg-white/10 dark:text-white">Ver historial</Link>
            <Link href="/difusion" className="btn-ghost border-gold/40 text-xs text-gold hover:bg-gold hover:text-noche">Kit de Difusión</Link>
          </div>
          <div className="mt-6 border-t border-white/10 pt-6">
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.25em] text-gold">Alertas de tus tiendas seguidas</p>
            <p className="mt-1 mb-3 text-[11px] leading-snug text-papel/70">Recibe un aviso en el teléfono cuando publiquen promociones y sorteos.</p>
            <PushEnable />
          </div>
        </div>

        {/* Panel derecho: autenticación */}
        <div className="card p-6 sm:p-8">
          {!configured && (
            <div role="status" className="mb-5 rounded-2xl border border-gold/40 bg-gold/10 p-4">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-naranja dark:text-gold"><Info size={16} aria-hidden /> Cuentas listas para activar</p>
              <p className="mt-1.5 text-xs leading-relaxed text-noche/75 dark:text-papel/80">
                La app ya funciona sin cuenta (favoritos e historial locales). Para habilitar registro e inicio de sesión reales:
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[11px] leading-relaxed text-noche/75 dark:text-papel/80">
                <li>Crea un proyecto gratuito en <b>supabase.com</b> (nunca reutilices proyectos de otros clientes).</li>
                <li>Ejecuta <code className="rounded bg-noche/10 px-1 dark:bg-white/10">supabase/schema.sql</code> en su SQL Editor.</li>
                <li>Copia <code className="rounded bg-noche/10 px-1 dark:bg-white/10">.env.example</code> a <code className="rounded bg-noche/10 px-1 dark:bg-white/10">.env.local</code> y pega URL + anon key.</li>
                <li>Reinicia la app. Este panel se activa solo.</li>
              </ol>
            </div>
          )}

          {checking ? (
            <div className="flex h-48 items-center justify-center"><Loader2 size={28} className="animate-spin text-naranja dark:text-gold" aria-label="Comprobando sesión" /></div>
          ) : sessionEmail ? (
            <div className="flex flex-col items-start gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15"><CheckCircle2 size={26} className="text-emerald-500" aria-hidden /></span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-noche dark:text-white">Sesión activa</h2>
                <p className="mt-1 break-all text-sm font-semibold text-noche/75 dark:text-papel/80">{sessionEmail}</p>
              </div>
              <p className="text-xs leading-relaxed text-noche/60 dark:text-papel/60">Tus favoritos se sincronizan automáticamente con la nube al iniciar sesión.</p>
              <button type="button" onClick={signOut} className="btn-ghost"><LogOut size={17} aria-hidden /> Cerrar sesión</button>
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div role="tablist" aria-label="Iniciar sesión o crear cuenta" className="grid grid-cols-2 rounded-2xl border border-noche/10 bg-noche/5 p-1 dark:border-white/10 dark:bg-white/5">
                {([['login', 'Iniciar sesión', LogIn], ['register', 'Crear cuenta', UserPlus]] as const).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => { setTab(id); setStatus('idle'); setMessage(null) }}
                    className={`flex h-12 items-center justify-center gap-2 rounded-xl font-display text-sm font-bold transition ${tab === id ? 'bg-noche text-gold shadow dark:bg-gold dark:text-noche' : 'text-noche/60 dark:text-papel/60'}`}
                  >
                    <Icon size={16} aria-hidden /> {label}
                  </button>
                ))}
              </div>

              <GoogleButton redirectTo="/cuenta" className="mt-4" />
              <div className="my-4 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-noche/10 dark:bg-white/10" />
                <span className="font-display text-[9px] font-extrabold uppercase tracking-[0.2em] text-noche/45 dark:text-papel/45">o con tu correo</span>
                <span className="h-px flex-1 bg-noche/10 dark:bg-white/10" />
              </div>

              <form onSubmit={submit} noValidate className="space-y-4" aria-label={tab === 'login' ? 'Formulario de inicio de sesión' : 'Formulario de registro'}>
                {tab === 'register' && (
                  <>
                    <div>
                      <label htmlFor="nombre" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Nombre</label>
                      <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Ej.: Carmen Rodríguez" className="input-base" maxLength={80} disabled={!configured} />
                    </div>
                    <PhoneVerification idPrefix="registro" phone={phone} onPhoneChange={setPhone} />
                  </>
                )}
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Correo</label>
                  <div className="relative">
                    <Mail size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/35 dark:text-papel/40" />
                    <input id="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@ejemplo.com" className="input-base pl-11" maxLength={120} disabled={!configured} aria-invalid={email.length > 0 && !validEmail} />
                  </div>
                  {email.length > 0 && !validEmail && <p className="field-error" role="alert"><AlertCircle size={12} aria-hidden /> Correo inválido.</p>}
                </div>
                <div>
                  <label htmlFor="password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Contraseña</label>
                  <div className="relative">
                    <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/35 dark:text-papel/40" />
                    <input id="password" type="password" autoComplete={tab === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" className="input-base pl-11" minLength={8} maxLength={72} disabled={!configured} aria-invalid={password.length > 0 && !validPassword} />
                  </div>
                  {password.length > 0 && !validPassword && <p className="field-error" role="alert"><AlertCircle size={12} aria-hidden /> Mínimo 8 caracteres.</p>}
                </div>

                {message && (
                  <p role="alert" className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${status === 'error' ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}`}>
                    {status === 'error' ? <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden /> : <CheckCircle2 size={14} className="mt-0.5 shrink-0" aria-hidden />} {message}
                  </p>
                )}

                {tab === 'register' && (
                  <p className="text-center text-[10px] leading-relaxed text-noche/50 dark:text-papel/50">
                    Al crear tu cuenta aceptas los <a href="/terminos" className="font-semibold text-naranja underline underline-offset-2 hover:no-underline dark:text-gold">Términos y Condiciones</a> y la <a href="/seguridad" className="font-semibold text-naranja underline underline-offset-2 hover:no-underline dark:text-gold">Política de Seguridad</a>.
                  </p>
                )}
                <button type="submit" disabled={!canSubmit} className="btn-gold w-full" aria-busy={status === 'sending'}>
                  {status === 'sending' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : tab === 'login' ? <LogIn size={18} aria-hidden /> : <UserPlus size={18} aria-hidden />}
                  {tab === 'login' ? 'Entrar a mi cuenta' : 'Crear mi cuenta'}
                </button>
                {!configured && <p className="text-center text-[10px] text-noche/50 dark:text-papel/50">El formulario se activa al configurar Supabase (ver arriba).</p>}
                <Link href="/mini" className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-gold/35 bg-noche px-4 py-3 text-left text-papel transition hover:border-gold dark:border-gold/30">
                  <span>
                    <span className="block text-[9px] font-bold uppercase tracking-[0.25em] text-gold">Mini Tienditas Nexovia</span>
                    <span className="block text-[11px] font-semibold text-papel/80">¿Vendes por ruta con fiado? Gestiona tu mini tienda, cobros y respaldos.</span>
                  </span>
                  <span aria-hidden className="shrink-0 font-display text-base font-extrabold text-gold">→</span>
                </Link>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
