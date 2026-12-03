import type { Metadata } from 'next'
import Link from 'next/link'
import { Crown, Star, Store, Check, X as XIcon, Megaphone, TrendingUp, Network, MessageCircle, BadgePercent, MousePointerClick, Truck, QrCode, Rocket, CalendarClock, ArrowRight } from 'lucide-react'
import { PublicarForm } from '@/features/publicar/publicar-form'
import { PLANS, whatsappLink } from '@/lib/constants'
import type { Plan } from '@/types'

export const metadata: Metadata = {
  title: 'Publicar mi tienda — Planes y suscripción',
  description: 'Publica tu tienda o servicio en Nexo Tiendas: visibilidad nacional, posicionamiento prioritario en portada y categorías, y tráfico compartido con toda la red. Planes Básico, Destacado y VIP.',
  alternates: { canonical: '/publicar' },
}

const PLAN_CARDS: { id: Plan; icon: typeof Store; highlight?: boolean; features: string[]; missing: string[] }[] = [
  {
    id: 'basico',
    icon: Store,
    features: ['Ficha completa en el listado general', 'Búsqueda por nombre, producto y ciudad', 'Botón de WhatsApp y enlace a tu web', 'Favoritos e historial para tus clientes', 'Galería de 2 fotos destacadas'],
    missing: ['Portada y recomendados', 'Sello Destacado / VIP'],
  },
  {
    id: 'destacado',
    icon: Star,
    highlight: true,
    features: ['Todo lo del plan Básico', 'Portada de tu categoría', 'Sello naranja “Destacado”', 'Posicionamiento prioritario en resultados', 'Prioridad de aprobación de cambios', 'Galería de 5 fotos destacadas'],
    missing: ['Sección Recomendados VIP en portada nacional'],
  },
  {
    id: 'vip',
    icon: Crown,
    features: ['Todo lo del plan Destacado', 'Carrusel “Recomendados” en portada nacional', 'Sello VIP dorado con brillo', 'Banner destacado y botón VIP', 'Máxima prioridad en buscador y categorías', 'Informe mensual de visitas de tu ficha', 'Galería de 12 fotos destacadas'],
    missing: [],
  },
]

const MINI_PLANS: { name: string; price: string; period: string; tagline: string; cta: string; badge?: string; highlight?: boolean; footnote: string }[] = [
  { name: '1er Mes Gratis', price: '$0', period: 'el primer mes', tagline: 'Configura tu catálogo, tus clientes y tu ruta con calma y pruébalo en la calle.', cta: 'Crear mi Mini Tiendita', badge: 'Sin tarjeta', footnote: 'Sin costo · se activa al crear tu tienda' },
  { name: 'Plan Semanal', price: '$3.00', period: '/ semana', tagline: 'Para quien opera por jornada: paga por semana, sin compromiso mensual.', cta: 'Activar plan semanal', footnote: 'Flexibilidad total · cancela cuando quieras' },
  { name: 'Plan Mensual', price: '$10.00', period: '/ mes', tagline: 'La opción recomendada: más conveniente que pagar semanas sueltas.', cta: 'Activar plan mensual', highlight: true, badge: 'Recomendado', footnote: 'Ahorras $2.00 vs. semanas sueltas' },
  { name: 'Plan Anual', price: '$96.00', period: '/ año', tagline: 'Equivale a $8.00/mes: la mayor estabilidad para todo el año.', cta: 'Activar plan anual', badge: 'Ahorro anual', footnote: 'Ahorras $24.00 vs. plan mensual' },
]

const MINI_FEATURES = [
  'Paginita pública con rutas programadas y consulta por código + QR',
  'Control de fiados y abonos en USD con referencia en Bs. (BCV)',
  'Filtro “De hoy”: cobros, entregas y pedidos con WhatsApp directo',
  'Inventario en ruta: carga del día, descuento y reposición automática',
  'Encargos “en espera de stock” con aviso de compromiso para el cliente',
  'Escáner QR desde la cámara, GPS/mapa y respaldos .json / .csv',
]

const FAQ = [
  { q: '¿Cuánto tarda en publicarse mi tienda?', a: 'Nuestro equipo valida tu solicitud en un máximo de 48 horas hábiles. Si nos escribes por WhatsApp con los datos completos, normalmente queda activa el mismo día.' },
  { q: '¿Necesito tener página web para entrar?', a: 'No. Puedes publicar solo con tu WhatsApp y tu ubicación: la ficha funciona como tu vitrina. Si tienes web o catálogo, la enlazamos con el botón “Entrar a la Tienda”.' },
  { q: '¿Cómo se renueva la suscripción?', a: 'Mensualmente por Pago Móvil, Zelle o transferencia. Sin permanencia: cancelas cuando quieras y tu ficha pasa al plan Básico o se desactiva, sin penalidad.' },
  { q: '¿Qué significa el tráfico cruzado de la red?', a: 'Cada web/tienda creada en la red muestra el widget de Nexo Tiendas en su pie de página: quien compra en una tienda descubre todas las demás. Más ojos sobre tu negocio, gratis.' },
  { q: '¿Puedo cambiar de plan después?', a: 'Claro. Subes de Básico a Destacado o VIP cuando quieras; el cambio se aplica al instante en portada y buscador.' },
  { q: '¿Las Mini Tienditas Nexovia van con mi plan de tienda?', a: 'No: tienen su propio plan porque incluyen el sistema operativo completo del vendedor en ruta — paginita pública con rutas y consulta por código/QR, escáner QR, fiados en USD + Bs. (BCV), inventario en ruta, filtro “De hoy” y respaldos .json/.csv. El primer mes es gratis; luego $3.00/semana, $10.00/mes o $96.00/año.' },
  { q: 'Tengo página web con Nexo, ¿cómo entro gratis a la app?', a: 'Marca la opción “Tengo plan de página web” en el formulario (o escríbenos por WhatsApp). Tu ficha hereda el nivel de destaque y el límite de fotos de tu plan web: Básico 2, Destacado 5 o VIP 12.' },
]

export default function PublicarPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-noche/10 bg-noche py-14 text-papel dark:border-white/10">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-gold">Publicar mi tienda</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Que te encuentren.<br />No que te busquen para siempre.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-papel/85">
            Miles de compradores usan Nexo Tiendas para decidir dónde comprar hoy. Tu vitrina en la red te da visibilidad nacional,
            posicionamiento prioritario y el efecto red: <strong className="text-white">todas las tiendas te recomiendan</strong>.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-papel/80">
            <li className="inline-flex items-center gap-2"><Megaphone size={16} className="text-gold" aria-hidden /> Publicidad continua dentro de la app</li>
            <li className="inline-flex items-center gap-2"><TrendingUp size={16} className="text-gold" aria-hidden /> Portada y categorías según tu plan</li>
            <li className="inline-flex items-center gap-2"><Network size={16} className="text-gold" aria-hidden /> Tráfico compartido con toda la red</li>
          </ul>
        </div>
      </section>

      {/* Planes */}
      <section aria-labelledby="planes-title" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 id="planes-title" className="section-title text-center">Elige tu nivel de visibilidad</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-noche/65 dark:text-papel/70">Sin permanencia · Precios en USD (equivalente en bolívares BCV o Pago Móvil) · Cancela cuando quieras.</p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PLAN_CARDS.map(({ id, icon: Icon, highlight, features, missing }) => (
            <div
              key={id}
              className={`card relative flex flex-col p-6 ${highlight ? 'border-gold ring-2 ring-gold md:-translate-y-2 md:shadow-glow' : ''}`}
            >
              {highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-naranja to-gold px-4 py-1 font-display text-[10px] font-extrabold uppercase tracking-widest text-noche">
                  Más popular
                </span>
              )}
              <Icon size={30} className="text-naranja dark:text-gold" aria-hidden />
              <h3 className="mt-3 font-display text-xl font-extrabold text-noche dark:text-white">{PLANS[id].label}</h3>
              <p className="mt-0.5 text-xs text-noche/60 dark:text-papel/60">{PLANS[id].tagline}</p>
              <p className="mt-4"><span className="font-display text-4xl font-extrabold text-noche dark:text-white">${PLANS[id].monthlyUsd}</span><span className="text-sm font-semibold text-noche/55 dark:text-papel/55"> / mes</span></p>
              <ul className="mt-4 space-y-2 text-sm text-noche/80 dark:text-papel/85">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2"><Check size={16} className="mt-0.5 shrink-0 text-emerald-500" aria-hidden /> {f}</li>
                ))}
                {missing.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-noche/40 dark:text-papel/40"><XIcon size={16} className="mt-0.5 shrink-0" aria-hidden /> {f}</li>
                ))}
              </ul>
              <Link href={`/checkout?plan=${id}`} className="btn-gold mt-5 w-full justify-center text-xs">
                Activar {PLANS[id].label} — ${PLANS[id].monthlyUsd} USD/mes
              </Link>
            </div>
          ))}
        </div>

        {/* Beneficio cruzado para clientes con plan web */}
        <aside aria-label="Beneficio para clientes con plan web" className="mt-6 flex flex-col items-start gap-3 rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
            <Network size={22} aria-hidden />
          </span>
          <div className="min-w-0 text-left">
            <p className="font-display text-sm font-extrabold text-noche dark:text-white">¿Ya tienes tu página web con Nexo? <span className="text-emerald-600 dark:text-emerald-400">Entras GRATIS a Nexo Tiendas.</span></p>
            <p className="mt-1 text-xs leading-relaxed text-noche/75 dark:text-papel/80">
              Los clientes con plan de página web con nosotros heredan automáticamente en la app el mismo nivel de destaque y el mismo límite de fotos de su plan:
              <strong> Básico → 2 fotos · Destacado → 5 fotos · VIP → 12 fotos</strong>. Márcalo en el formulario y te activamos la ficha sin costo.
            </p>
          </div>
        </aside>

        {/* ═══════════ PLANES MINI TIENDITAS NEXOVIA ═══════════ */}
        <section id="mini-planes" aria-labelledby="mini-planes-title" className="mt-12 scroll-mt-28 rounded-3xl border border-gold/30 bg-noche p-6 text-papel sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-gold"><Truck size={13} aria-hidden /> Mini Tienditas Nexovia</p>
              <h2 id="mini-planes-title" className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">¿Vendes en ruta?<br /><span className="text-gold">Tu libreta de fiados, en tu teléfono.</span></h2>
              <p className="mt-2 text-xs leading-relaxed text-papel/75 sm:text-sm">Vendedores ambulantes, reparto casa por casa, bodeguitas y comercios de cercanía. Todo vive dentro de Nexo Tiendas: tu panel del vendedor, tu paginita pública y la cuenta de tu cliente — sin instalar nada aparte.</p>
            </div>
            <a href={whatsappLink('Hola Nexo Tiendas, quiero información de los planes Mini Tienditas Nexovia.')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gold/40 px-4 py-2.5 font-display text-[10px] font-extrabold uppercase tracking-widest text-gold transition hover:bg-gold/10"><MessageCircle size={14} aria-hidden /> ¿Dudas? WhatsApp</a>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {MINI_PLANS.map((plan) => (
              <div key={plan.name} className={`relative flex flex-col rounded-2xl border p-5 transition ${plan.highlight ? 'border-gold bg-gold/10 shadow-glow ring-2 ring-gold' : 'border-white/10 bg-white/5'}`}>
                {plan.badge && (
                  <span className={`absolute -top-3 left-4 whitespace-nowrap rounded-full px-3 py-1 font-display text-[9px] font-extrabold uppercase tracking-widest ${plan.highlight ? 'bg-gradient-to-r from-naranja to-gold text-noche' : 'border border-gold/50 bg-noche text-gold'}`}>{plan.badge}</span>
                )}
                <h3 className="font-display text-sm font-extrabold uppercase tracking-widest text-gold">{plan.name}</h3>
                <p className="mt-2"><span className="font-display text-4xl font-extrabold text-white">{plan.price}</span><span className="text-xs font-semibold text-papel/60"> {plan.period}</span></p>
                <p className="mt-2 text-[11px] leading-snug text-papel/70">{plan.tagline}</p>
                <Link href="/mini" className={`mt-4 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl font-display text-[11px] font-extrabold uppercase tracking-wider transition ${plan.highlight ? 'btn-gold' : 'border border-gold/45 text-gold hover:bg-gold/10'}`}>
                  {plan.highlight ? <Rocket size={14} aria-hidden /> : <Store size={14} aria-hidden />} {plan.cta}
                </Link>
                <p className="mt-2 text-[8px] font-semibold uppercase tracking-widest text-papel/40">{plan.footnote}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-5">
            <ul className="grid gap-1.5 text-[11px] font-semibold text-papel/85 sm:grid-cols-2 lg:col-span-4">
              {MINI_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-1.5"><Check size={14} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden /> {f}</li>
              ))}
            </ul>
            <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-white/5 p-4 text-center lg:col-span-1">
              <QrCode size={26} className="mx-auto text-gold" aria-hidden />
              <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-papel/60">Tu cliente consulta su cuenta con un simple código, sin registrarse</p>
              <Link href="/mini" className="mt-2 inline-flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-gold underline decoration-gold/50 underline-offset-2 hover:opacity-80">Ver cómo funciona <ArrowRight size={12} aria-hidden /></Link>
            </div>
          </div>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[9px] font-semibold uppercase tracking-widest text-papel/40"><CalendarClock size={11} aria-hidden /> Sin permanencia en todos los planes · USD con referencia en Bs. (BCV) · cancela cuando quieras</p>
        </section>

        {/* Formulario + lateral de beneficios */}
        <div className="mt-12 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3"><PublicarForm /></div>
          <aside className="flex flex-col gap-4 lg:col-span-2">
            <div className="card p-6">
              <h3 className="font-display text-base font-extrabold text-noche dark:text-white">Por qué conviene suscribirse</h3>
              <ul className="mt-3 space-y-3 text-sm text-noche/80 dark:text-papel/85">
                <li className="flex items-start gap-2.5"><MousePointerClick size={17} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden /> <span><strong>Publicidad continua en la app</strong> que tus compradores ya usan para decidir dónde comprar.</span></li>
                <li className="flex items-start gap-2.5"><BadgePercent size={17} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden /> <span><strong>Posicionamiento prioritario</strong> en portada, categorías y buscador según tu plan.</span></li>
                <li className="flex items-start gap-2.5"><Network size={17} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden /> <span><strong>Tráfico cruzado</strong>: cada web creada en la red enlaza a Nexo Tiendas y te trae clientes.</span></li>
              </ul>
            </div>
            <div className="card border-emerald-600/30 p-6">
              <h3 className="font-display text-base font-extrabold text-noche dark:text-white">¿Prefieres hablar directo?</h3>
              <p className="mt-1 text-sm text-noche/70 dark:text-papel/75">Nuestro equipo comercial responde en minutos por WhatsApp.</p>
              <a href={whatsappLink('Hola Nexo Tiendas, quiero información de los planes para publicar mi negocio.')} target="_blank" rel="noopener noreferrer" className="btn-gold mt-4 w-full">
                <MessageCircle size={18} aria-hidden /> Escribir por WhatsApp
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" aria-labelledby="faq-title" className="border-t border-noche/10 bg-white/50 py-12 dark:border-white/10 dark:bg-noche-800/40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 id="faq-title" className="section-title text-center !text-2xl">Preguntas frecuentes</h2>
          <div className="mt-6 divide-y divide-noche/10 rounded-2xl border border-noche/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-noche-700/60">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-bold text-noche focus-visible:outline-none dark:text-white [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-naranja transition-transform duration-300 group-open:rotate-45 dark:text-gold">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-noche/75 dark:text-papel/80">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
