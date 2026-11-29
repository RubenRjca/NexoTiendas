import type { Metadata } from 'next'
import { ShieldCheck } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacidad y datos',
  description: 'Qué datos guarda Nexo Tiendas, dónde se almacenan y cómo ejerces tus derechos.',
  alternates: { canonical: '/privacidad' },
}

export default function PrivacidadPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold"><ShieldCheck size={14} aria-hidden /> Legal</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Privacidad y datos</h1>

      <div className="prose-sm mt-6 space-y-5 text-sm leading-relaxed text-noche/80 dark:text-papel/85">
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">1. Favoritos e historial</h2>
          <p className="mt-1.5">Se guardan <strong>únicamente en tu dispositivo</strong> (localStorage del navegador). No viajan a nuestros servidores ni los ven anunciantes. Puedes borrarlos en cualquier momento desde Ajustes de tu navegador o desde <a href="/historial" className="font-semibold text-naranja underline underline-offset-2 dark:text-gold">/historial</a>.</p>
        </section>
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">2. Cuenta (opcional)</h2>
          <p className="mt-1.5">Si creas cuenta, la autenticación la procesa <strong>Supabase</strong> (infraestructura dedicada). Tu contraseña viaja cifrada (TLS), se almacena con hash irreversible gestionado por el proveedor y <strong>nunca pasa por nuestro código en claro</strong> ni se guarda en el navegador. Solo guardamos tu correo y, si lo sincronizas, tus favoritos.</p>
        </section>
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">3. Solicitudes de publicación</h2>
          <p className="mt-1.5">Los datos que envías en “Publicar mi tienda” (nombre del negocio, teléfono, ciudad y plan de interés) se usan exclusivamente para gestionar tu alta comercial. No se venden ni ceden a terceros. Puedes pedir su corrección o eliminación por WhatsApp o correo.</p>
        </section>
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">4. Cookies y publicidad</h2>
          <p className="mt-1.5">Nexo Tiendas <strong>no usa cookies de seguimiento publicitario</strong> ni píxeles de terceros. La única cookie del panel de administración (<code className="rounded bg-noche/10 px-1 dark:bg-white/10">nexo_admin_session</code>) es httpOnly, firmada y exclusiva del equipo administrador.</p>
        </section>
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">5. Enlaces externos</h2>
          <p className="mt-1.5">Cada ficha enlaza al sitio o WhatsApp del negocio. Nexo Tiendas no es responsable del contenido ni de las operaciones de esos sitios; verifícalos como harías con cualquier comercio.</p>
        </section>
      </div>
    </div>
  )
}
