import type { Metadata } from 'next'
import Link from 'next/link'
import { FileText, ShieldCheck, ArrowRight } from 'lucide-react'
import { CONTACT_EMAIL, whatsappLink } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Términos y Condiciones de Uso',
  description: 'Naturaleza de Nexo Tiendas, exención total de responsabilidad, política anti-fraude y reglas para comercios, ofertas y vacantes.',
  alternates: { canonical: '/terminos' },
}

const UPDATED = '29 de noviembre de 2026'

export default function TerminosPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold">
        <FileText size={14} aria-hidden /> Legal
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Términos y Condiciones de Uso</h1>
      <p className="mt-2 text-xs font-semibold text-noche/55 dark:text-papel/55">Última actualización: {UPDATED} · Aplica a <strong>nexotiendas.vercel.app</strong> y <strong>NexoTiendas.app</strong></p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-noche/80 dark:text-papel/85">
        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">1. Naturaleza de la Plataforma</h2>
          <p className="mt-1.5">
            <strong>Nexo Tiendas</strong> es estrictamente una <strong>herramienta tecnológica de directorio digital, visibilidad y conexión informativa</strong> para que los usuarios encuentren, comparen y guarden sus comercios, ofertas, promociones y vacantes favoritas en un solo lugar. Nexo Tiendas <strong>no es una tienda, no es un marketplace que procesa compras y no es un intermediario de pagos</strong>. Es el equivalente digital de un directorio impreso moderno: mostramos información; la negociación ocurre directamente entre el usuario y el comercio.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">2. Exención Total de Responsabilidad</h2>
          <p className="mt-1.5"><strong>Nexo Tiendas no procesa pagos, no cobra comisiones por venta, no custodia productos ni garantiza entregas.</strong> Cualquier negociación, pago, envío, cambio o acuerdo realizado a través de WhatsApp, redes sociales, llamadas o enlaces externos <strong>ocurre bajo la exclusiva responsabilidad del usuario comprador y el comerciante</strong>. En ningún caso Nexo Tiendas responderá por: pérdidas de dinero, productos defectuosos, incumplimientos, publicidad engañosa de terceros, ni por disputas entre particulares derivadas de esas gestiones.</p>
          <p className="mt-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
            Nexo Tiendas es únicamente un directorio informativo y no intermedia pagos ni se hace responsable por acuerdos externos.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">3. Política Anti-Fraude y Derecho de Admisión</h2>
          <p className="mt-1.5">Está absolutamente prohibido en la red:</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Crear <strong>tiendas ficticias</strong> o suplantar la identidad de comercios reales.</li>
            <li>Usar <strong>imágenes, nombres o marcas ajenas</strong> para engañar a los usuarios.</li>
            <li>Exigir <strong>pagos por adelantado</strong> de forma fraudulenta o bajo presión.</li>
            <li>Publicar <strong>vacantes falsas</strong> con fines de estafa, cobro de dinero o recolección ilícita de datos.</li>
            <li>Publicar promociones, sorteos o premios inexistentes.</li>
          </ul>
          <p className="mt-2">Nexo Tiendas se reserva el derecho de <strong>suspender o eliminar permanentemente —sin reembolso— cualquier perfil reportado o fraudulento</strong>, de ocultarlo del catálogo público y de <strong>colaborar con las autoridades competentes</strong> en caso de delito informático o estafa, suministrando la información disponible conforme a la ley.</p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">4. Uso de Vacantes y Promociones</h2>
          <p className="mt-1.5">Los comercios son los <strong>únicos responsables de la veracidad de sus ofertas, sorteos, promociones y vacantes laborales</strong>. Toda vacante publicitará una vigencia limitada (3, 7, 15 o 30 días) y se retirará automáticamente al vencer. Las ofertas y dinámicas con premio indican fechas de vigencia: una vez vencidas, carecen de validez. Nexo Tiendas no verifica ni garantiza la contratación efectiva ni el cumplimiento de los premios anunciados.</p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">5. Niveles de Insignia y Límites de la Verificación</h2>
          <p className="mt-1.5">Cada ficha muestra uno de estos niveles:</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li><strong>Perfil registrado</strong> (discreto, ámbar): solicitud registrada, aún sin validar. Verifica antes de realizar pagos.</li>
            <li><strong>Tienda Verificada</strong> (sello verde): administración validó la existencia y legitimidad básica del negocio.</li>
            <li><strong>Tienda Física Auditada</strong> (sello dorado): Nexo comprobó el local físico del comercio.</li>
          </ul>
          <p className="mt-2">La verificación es un <strong>filtro de confianza, no una garantía absoluta</strong>. Ninguna insignia libera al usuario de su deber de prudencia en acuerdos externos.</p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">6. Reportes y Suspensión Automática</h2>
          <p className="mt-1.5">Cualquier usuario puede reportar una tienda o vacante con el botón <strong>“Reportar actividad sospechosa / fraude”</strong> (motivos: posible estafa o pago adelantado, tienda ficticia o suplantación, vacante falsa u otro, más comentario opcional). Si un perfil acumula <strong>3 reportes distintos sin resolver</strong>, pasa automáticamente a estado <strong>suspendido</strong> y <strong>deja de ser visible en el catálogo público de inmediato</strong>, mientras administración realiza una revisión manual y decide su reactivación o eliminación.</p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">7. Propiedad Intelectual y Uso Aceptable</h2>
          <p className="mt-1.5">Los textos, la marca, el isotipo y el diseño de Nexo Tiendas pertenecen a sus titulares. Queda permitido compartir enlaces a fichas públicas (incluido el parámetro <code className="rounded bg-noche/10 px-1 dark:bg-white/10">?ref=compartido</code>) y usar el Kit de Difusión oficial para promover la red. Queda prohibido copiar, extraer datos del catálogo o hacer scraping automatizado sin autorización escrita.</p>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-base font-extrabold text-noche dark:text-white">8. Cambios y Contacto</h2>
          <p className="mt-1.5">Podemos actualizar estos términos publicando la nueva versión en esta página con su fecha. El uso continuado tras la publicación implica aceptación. Para consultas sobre estos términos: <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-naranja underline underline-offset-2 dark:text-gold">{CONTACT_EMAIL}</a> o <a href={whatsappLink('Hola, tengo una consulta sobre los Términos y Condiciones de Nexo Tiendas.')} target="_blank" rel="noopener noreferrer" className="font-semibold text-naranja underline underline-offset-2 dark:text-gold">WhatsApp</a>.</p>
        </section>

        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-noche/10 p-5 dark:border-white/10 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-sm font-semibold text-noche/80 dark:text-papel/80"><ShieldCheck size={18} className="text-emerald-600 dark:text-emerald-400" aria-hidden /> ¿Quieres aprender a comprar seguro en la red?</p>
          <Link href="/seguridad" className="btn-gold shrink-0 !py-2.5 text-xs">Política de Seguridad <ArrowRight size={14} aria-hidden /></Link>
        </div>
      </div>
    </div>
  )
}
