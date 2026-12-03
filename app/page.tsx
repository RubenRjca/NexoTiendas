import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight, MapPin, ShieldCheck, Sparkles, Store, ShoppingBag, MessageCircle, BadgeCheck, ChevronRight,
} from 'lucide-react'
import { SEED_STORES } from '@/features/stores/seed-data'
import { featuredStores } from '@/features/stores/search'
import { FeaturedCarousel } from '@/components/featured-carousel'
import { HomeExplorer } from '@/components/home-explorer'
import { CategoryRails } from '@/components/category-rails'
import { whatsappLink, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/constants'
import { StandaloneHome } from '@/components/standalone-home'
import { MiniTienditasSection } from '@/components/mini/MiniTienditasSection'

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: 'es',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/?q={search_term_string}#explorar` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
      areaServed: { '@type': 'Place', name: 'Hispanoamérica' },
    },
  ],
}

export default function HomePage() {
  const featured = featuredStores(SEED_STORES)
  const totalStates = new Set(SEED_STORES.map((s) => s.state)).size

  return (
    <>
      <StandaloneHome />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ══════════ HERO ══════════ */}
      <section className="web-only relative overflow-hidden bg-noche text-papel">
        {/* Degradados de ambiente */}
        <div aria-hidden className="pointer-events-none absolute -left-32 top-[-20%] h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-32 bottom-[-30%] h-96 w-96 rounded-full bg-gold/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div className="text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
              <MapPin size={12} aria-hidden /> Red hispanohablante · Hispanoamérica
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
              Tu conexión directa con el{' '}
              <span className="bg-gradient-to-r from-violet-400 via-amber-300 to-gold bg-clip-text text-transparent">comercio local</span>
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-papel/85 lg:mx-0">
              Todas las tiendas, servicios y oficios de la red Nexo en un solo lugar ligero. Sin descargar 20 apps: una sola, gratis, en toda Hispanoamérica.
            </p>
            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row lg:justify-start sm:justify-center">
              <a href="#explorar" className="btn-gold w-full sm:w-auto">
                <ShoppingBag size={18} aria-hidden /> Explorar tiendas <ArrowRight size={16} aria-hidden />
              </a>
              <Link href="/publicar" className="btn-ghost w-full border-white/20 text-white hover:bg-white/10 dark:text-white sm:w-auto">
                Publicar mi tienda <ChevronRight size={16} aria-hidden />
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] font-semibold text-papel/70 lg:justify-start">
              <li className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-400" aria-hidden /> Negocios verificados</li>
              <li className="inline-flex items-center gap-1.5"><Sparkles size={14} className="text-gold" aria-hidden /> Recomendados VIP y Destacados</li>
              <li className="inline-flex items-center gap-1.5"><Store size={14} className="text-violet-300" aria-hidden /> Sin comisiones por venta</li>
            </ul>
          </div>

          {/* Arte del isotipo con tarjetas flotantes */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-lg">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-noche-700 via-noche-800 to-black p-6 shadow-glow sm:p-10">
              <Image
                src="/brand/isotipo.png"
                alt="Nexo Tiendas — cubo modular formado por cajas de colores violeta y dorado con fachada de tienda en la cima"
                width={560}
                height={560}
                priority
                sizes="(max-width: 1024px) 90vw, 540px"
                className="mx-auto w-full max-w-[420px] object-contain"
              />
            </div>
            <div aria-hidden className="absolute -left-2 top-6 hidden rounded-2xl border border-white/10 bg-noche/90 px-4 py-3 shadow-glow backdrop-blur sm:block">
              <p className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-gold"><BadgeCheck size={12} /> Verificado</p>
              <p className="mt-0.5 text-xs font-semibold text-white">Viste Bien · Chacao</p>
            </div>
            <div aria-hidden className="absolute -right-2 bottom-8 hidden rounded-2xl border border-white/10 bg-noche/90 px-4 py-3 shadow-glow backdrop-blur sm:block">
              <p className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-violet-300"><Sparkles size={12} /> VIP</p>
              <p className="mt-0.5 text-xs font-semibold text-white">Panadería La Espiga Dorada</p>
            </div>
          </div>
        </div>

        {/* Franja de estadísticas */}
        <div className="relative border-t border-white/10 bg-black/25">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-white/10 text-center sm:grid-cols-4">
            {[
              [`${SEED_STORES.length}+`, 'Tiendas piloto en la red'],
              [`${totalStates}`, 'Regiones con tiendas'],
              ['8', 'Categorías de comercio'],
              ['100%', 'Gratis para compradores'],
            ].map(([n, label]) => (
              <div key={label} className="px-2 py-4 sm:py-5">
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-xl font-extrabold text-gold sm:text-2xl">{n}</dd>
                <dd className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-papel/60 sm:text-[11px]">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ══════════ CONTENIDO ══════════ */}
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6">
        {/* Explorar Tiendas primero: bloque principal del Inicio */}
        <HomeExplorer stores={SEED_STORES} />
        {/* Solo visible en la app instalada: Categorías de tienda en carrusel horizontal */}
        <div className="mt-12"><CategoryRails stores={SEED_STORES} /></div>
        <div className="mt-2 empty:hidden"><FeaturedCarousel stores={featured} /></div>
      </div>

      {/* ══════════ MINI TIENDITAS NEXOVIA (ruta + fiado) ══════════ */}
      <MiniTienditasSection />

      {/* ══════════ CTA PARA COMERCIOS ══════════ */}
      <section className="web-only relative overflow-hidden border-t border-white/10 bg-gradient-to-br from-noche-800 via-noche to-black py-14 text-papel">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-naranja/10 blur-3xl" />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-gold">Para tiendas y oficios</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">¿Tienes un negocio?<br />Tus próximos clientes ya están en la red.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-papel/85 sm:text-base">
            Publica tu tienda o servicio y aparece en portada, en tu categoría y en el buscador de todo el país.
            Tráfico cruzado con toda la red: cada tienda recomienda a las demás.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/publicar" className="btn-gold w-full sm:w-auto">
              <Store size={18} aria-hidden /> Ver planes y publicar <ArrowRight size={16} aria-hidden />
            </Link>
            <a href={whatsappLink('Hola Nexo Tiendas, quiero publicar mi negocio en la red.')} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full border-white/20 text-white hover:bg-white/10 dark:text-white sm:w-auto">
              <MessageCircle size={18} aria-hidden /> Hablar por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
