import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck, ShieldAlert, BadgeCheck, Award, CircleAlert, ArrowRight, MessageCircle, CheckCircle2 } from 'lucide-react'
import { CONTACT_EMAIL, whatsappLink, SITE_NAME } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Política de Seguridad Anti-Fraude',
  description: 'Cómo comprar seguro en Nexo Tiendas: insignias de verificación, señales de alerta, sistema anti-fraude con suspensión automática y cómo reportar fraude.',
  alternates: { canonical: '/seguridad' },
}

export default function SeguridadPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold"><ShieldCheck size={14} aria-hidden /> Seguridad</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Política de Seguridad Anti-Fraude</h1>
      <p className="mt-2 text-sm leading-relaxed text-noche/70 dark:text-papel/75">Tu seguridad vale más que cualquier oferta. Esta página resume cómo protegerte al comprar o postularte a través de {SITE_NAME}.</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-noche/80 dark:text-papel/85">
        {/* Consejo de seguridad */}
        <section className="rounded-3xl border border-gold/40 bg-gradient-to-br from-amber-50 to-orange-50 p-5 dark:from-[#1a2244] dark:to-[#1d1524]">
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-noche dark:text-white"><ShieldAlert size={19} className="text-naranja dark:text-gold" aria-hidden /> Consejo de Seguridad Nexo Tiendas</h2>
          <p className="mt-1.5 font-semibold leading-relaxed text-noche/90 dark:text-papel/90">
            Nunca envíes pagos por adelantado por WhatsApp, Pago Móvil, transferencias o criptomonedas si no conoces físicamente el comercio o no estás 100% seguro de su reputación. Nexo Tiendas es únicamente un directorio informativo y no intermedia pagos ni se hace responsable por acuerdos externos.
          </p>
        </section>

        {/* Cómo comprar seguro */}
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">Compra y contrata seguro: 6 reglas de oro</h2>
          <ul className="mt-2 space-y-1.5">
            {[
              'Prefiere comercios con sello Verificada o Física Auditada.',
              'Contra entrega o presencial: paga cuando recibes el producto o el servicio.',
              'Verifica la reputación: busca el nombre del negocio y su número en la web antes de transferir.',
              'Desconfía de precios absurdamente bajos, urgencia (“solo hoy”) y pagos a cuentas de terceros.',
              'Pide factura o comprobante y guarda las conversaciones.',
              'Ante vacantes: nadie legítimo cobra por emplearte. Si te piden dinero por “examen”, “garantía” o “visado”, es fraude.',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden /><span>{t}</span></li>
            ))}
          </ul>
        </section>

        {/* Insignias */}
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">Las 3 insignias de la red</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300"><CircleAlert size={13} aria-hidden /> Perfil registrado</p>
              <p className="mt-1 text-xs text-noche/75 dark:text-papel/75">Aún sin validar por administración. Verifica antes de realizar pagos.</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300"><BadgeCheck size={13} aria-hidden /> Tienda Verificada</p>
              <p className="mt-1 text-xs text-noche/75 dark:text-papel/75">Existencia y legitimidad básica validada por administración de Nexo.</p>
            </div>
            <div className="rounded-2xl border border-gold/50 bg-gradient-to-br from-amber-400/15 to-yellow-300/10 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-gold"><Award size={13} aria-hidden /> Física Auditada</p>
              <p className="mt-1 text-xs text-noche/75 dark:text-papel/75">Nexo comprobó el local físico del comercio con visita o evidencia documental.</p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-noche/55 dark:text-papel/55">Ninguna insignia sustituye tu criterio: la verificación es un filtro de confianza, no una garantía absoluta.</p>
        </section>

        {/* Señales de alerta */}
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">Señales de alerta frecuentes</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Piden <strong>Pago Móvil o transferencia por adelantado</strong> a nombre de un tercero.</li>
            <li>El WhatsApp o la cuenta no coinciden con el del negocio publicado.</li>
            <li>Prometen envío “hoy” sin punto de encuentro ni factura.</li>
            <li>Presionan con cupos limitados o amenazan con “perder la oferta”.</li>
            <li>Vacantes con salario fuera de mercado o que exigen dinero por adelantado.</li>
            <li>Fotos de productos robadas de otras tiendas (búscalas con “buscar imagen”).</li>
          </ul>
        </section>

        {/* Sistema anti-fraude */}
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">Cómo funciona nuestro sistema anti-fraude</h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li><strong>Filtro de entrada:</strong> ninguna tienda ni solicitud se publica sin revisión humana previa (estado <em>en revisión</em> hasta ser aprobada desde administración).</li>
            <li><strong>Reporte ciudadano:</strong> botón “Reportar actividad sospechosa / fraude” en cada ficha y cada vacante (motivos predefinidos y comentario).</li>
            <li><strong>Suspensión automática:</strong> 3 reportes distintos sin resolver ⇒ el perfil se <strong>suspende y desaparece del catálogo público de inmediato</strong>.</li>
            <li><strong>Alerta prioritaria:</strong> el panel de administración recibe una alerta de revisión prioritaria; administración decide reactivar, mantener la suspensión o eliminar el perfil, y colabora con autoridades si hay delito.</li>
          </ol>
        </section>

        {/* Cómo reportar */}
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">¿Sospechas de un fraude? Esto es lo que debes hacer</h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li><strong>No pagues nada.</strong> Ningún paso posterior vale más que tu dinero.</li>
            <li>Toca <strong>“Reportar actividad sospechosa / fraude”</strong> en la ficha de la tienda o en la vacante y describe lo ocurrido.</li>
            <li>Nos escribes por WhatsApp o correo con capturas y comprobantes.</li>
            <li>Si ya pagaste: contacta a tu banco o Pago Móvil de inmediato para intentar revertir la operación y guarda todo como evidencia.</li>
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={whatsappLink('Hola, quiero reportar una actividad sospechosa en Nexo Tiendas.')} target="_blank" rel="noopener noreferrer" className="btn-gold !py-2.5 text-xs"><MessageCircle size={15} aria-hidden /> Reportar por WhatsApp</a>
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Reporte de fraude — Nexo Tiendas')}`} className="inline-flex items-center gap-2 rounded-xl border border-noche/15 px-4 py-2.5 text-xs font-bold text-noche/75 transition hover:border-gold dark:border-white/15 dark:text-papel/80">{CONTACT_EMAIL}</a>
          </div>
        </section>

        <p className="text-xs leading-relaxed text-noche/55 dark:text-papel/55">
          Nexo Tiendas no procesa pagos ni garantiza acuerdos externos. Al usar la plataforma aceptas los{' '}
          <Link href="/terminos" className="font-semibold text-naranja underline underline-offset-2 dark:text-gold">Términos y Condiciones</Link>.{' '}
          Este aviso no constituye asesoría legal; ante un delito, denuncia también ante el CICPC o la Fiscalía de tu localidad.{' '}
          <Link href="/terminos" className="inline-flex items-center gap-1 font-semibold text-naranja underline underline-offset-2 dark:text-gold">Ver Términos completos <ArrowRight size={12} aria-hidden /></Link>
        </p>
      </div>
    </div>
  )
}
