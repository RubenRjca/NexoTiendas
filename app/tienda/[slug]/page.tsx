import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import {
  MapPin, Phone, Clock, ExternalLink, ShieldCheck, ShieldAlert, Star, ChevronRight, Store as StoreIcon, Navigation,
} from 'lucide-react'
import { SEED_STORES } from '@/features/stores/seed-data'
import { categoryLabel, SITE_NAME, SITE_URL } from '@/lib/constants'
import { StoreMonogram } from '@/components/store-monogram'
import { PlanBadge } from '@/components/plan-badge'
import { StoreCard } from '@/components/store-card'
import { FavoriteButton } from '@/components/favorite-button'
import { VisitButtons } from '@/components/visit-buttons'
import { FollowButton } from '@/components/follow-button'
import { SocialLinks } from '@/components/social-links'
import { StoreGalleryLive } from '@/components/store-gallery-live'
import { VerifiedBadge } from '@/components/verified-badge'
import { ShareStoreButton } from '@/components/share-store-button'
import { ReportFraudButton } from '@/components/report-fraud-button'
import { SecureExternalLink } from '@/components/secure-external-link'
import { RefWelcome } from '@/components/ref-welcome'
import { CouponClaim } from '@/components/coupon-claim'

export function generateStaticParams() {
  return SEED_STORES.map((s) => ({ slug: s.slug }))
}

const tierOf = (s: { verifiedTier?: 'none' | 'verified' | 'physical'; verified: boolean }) =>
  s.verifiedTier ?? (s.verified ? 'verified' : 'none')

const TIER_OG_PREFIX = {
  none: 'Perfil registrado — verifica el comercio antes de pagar. ',
  verified: '✅ Negocio verificado por Nexo Tiendas. ',
  physical: '🏅 Tienda Física Auditada (local comprobado). ',
} as const

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const store = SEED_STORES.find((s) => s.slug === params.slug)
  if (!store) return { title: 'Tienda no encontrada' }
  const tier = tierOf(store)
  const title = `${store.name} — ${store.offer} en ${store.city}`
  const description = `${TIER_OG_PREFIX[tier]}${store.description}`
  const photo = store.photos?.[0]?.url
  const ogImage = photo
    ? [{ url: photo, alt: store.photos?.[0]?.alt || store.name }]
    : [{ url: '/images/share/nexo-share-16x9.jpg', width: 1200, height: 630, alt: 'Nexo Tiendas — directorio digital del comercio local venezolano' }]
  return {
    title,
    description,
    alternates: { canonical: `/tienda/${store.slug}` },
    openGraph: {
      title: `${tier === 'none' ? '' : tier === 'physical' ? '🏅 ' : '✅ '}${title}`,
      description,
      type: 'website',
      url: `${SITE_URL}/tienda/${store.slug}`,
      images: ogImage,
    },
    twitter: { card: 'summary_large_image', title, description, images: ogImage.map((i) => i.url) },
  }
}

export default function StoreDetailPage({ params }: { params: { slug: string } }) {
  const store = SEED_STORES.find((s) => s.slug === params.slug)
  if (!store || !store.active || (store.status ?? 'active') !== 'active') notFound()
  const tier = tierOf(store)

  const related = SEED_STORES.filter(
    (s) => s.active && (s.status ?? 'active') === 'active' && s.id !== store.id && (s.category === store.category || s.state === store.state),
  ).slice(0, 3)

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${store.address}, ${store.city}, ${store.state}, Venezuela`,
  )}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: store.name,
    description: store.description,
    url: store.url,
    telephone: store.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: store.address,
      addressLocality: store.city,
      addressRegion: store.state,
      addressCountry: 'VE',
    },
    aggregateRating: { '@type': 'AggregateRating', ratingValue: store.rating, reviewCount: store.reviews },
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Migas de pan" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-noche/55 dark:text-papel/55">
        <Link href="/" className="hover:text-naranja dark:hover:text-gold">Inicio</Link>
        <ChevronRight size={12} aria-hidden />
        <Link href={`/?q=${encodeURIComponent(categoryLabel(store.category))}#explorar`} className="hover:text-naranja dark:hover:text-gold">{categoryLabel(store.category)}</Link>
        <ChevronRight size={12} aria-hidden />
        <span aria-current="page" className="text-noche dark:text-white">{store.name}</span>
      </nav>

      {/* Cintillo fijo de seguridad (v3) */}
      <div role="note" aria-label="Aviso de seguridad" className="sticky top-16 z-20 mt-3 flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-400/90 px-3 py-2 text-[11px] font-semibold leading-snug text-amber-950 shadow-sm backdrop-blur dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200">
        <ShieldAlert size={15} className="shrink-0" aria-hidden />
        <span>
          <strong>Directorio informativo:</strong> nunca envíes pagos por adelantado.{' '}
          <Link href="/seguridad" className="underline underline-offset-2 hover:no-underline">Política de Seguridad</Link>
          {' · '}
          <Link href="/terminos" className="underline underline-offset-2 hover:no-underline">Términos</Link>
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* ── Ficha principal ── */}
        <article className="card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <StoreMonogram name={store.name} color={store.logoColor} logoUrl={store.logoUrl} size={96} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <PlanBadge plan={store.plan} />
                <VerifiedBadge tier={tier} withNotice={tier === 'none'} />
                <ShareStoreButton slug={store.slug} name={store.name} className="ml-auto" />
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-noche dark:text-white sm:text-3xl">{store.name}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-noche/65 dark:text-papel/65">
                <MapPin size={14} aria-hidden /> {store.zone ? `${store.zone}, ` : ''}{store.city}, {store.state}
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-noche/65 dark:text-papel/65" aria-label={`Calificación ${store.rating} de 5 con ${store.reviews} reseñas`}>
                <Star size={14} className="fill-gold text-gold" aria-hidden /> {store.rating.toFixed(1)} <span className="font-normal">· {store.reviews.toLocaleString('es-VE')} reseñas · En la red desde {store.since}</span>
              </p>
            </div>
          </div>

          <p className="mt-6 font-display text-lg font-bold text-naranja dark:text-gold">{store.offer}.</p>
          <p className="mt-2 leading-relaxed text-noche/85 dark:text-papel/90">{store.description}</p>

          <dl className="mt-6 grid gap-3 rounded-2xl border border-noche/10 p-4 text-sm dark:border-white/10 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <MapPin size={16} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden />
              <div>
                <dt className="font-display text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Dirección</dt>
                <dd className="mt-0.5 text-noche/85 dark:text-papel/85">{store.address}</dd>
                <SecureExternalLink href={mapUrl} className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-naranja hover:underline dark:text-gold" title="Abrir en Google Maps">
                  <Navigation size={11} aria-hidden /> Abrir en Google Maps
                </SecureExternalLink>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone size={16} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden />
              <div>
                <dt className="font-display text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Teléfono</dt>
                <dd className="mt-0.5"><a href={`tel:${store.phone.replace(/[^+\d]/g, '')}`} className="font-semibold text-noche/90 hover:underline dark:text-papel/90">{store.phone}</a></dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock size={16} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden />
              <div>
                <dt className="font-display text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Horario</dt>
                <dd className="mt-0.5 text-noche/85 dark:text-papel/85">{store.hours}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ExternalLink size={16} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden />
              <div>
                <dt className="font-display text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Web</dt>
                <dd className="mt-0.5 max-w-full truncate text-noche/85 dark:text-papel/85">{store.url.replace(/^https?:\/\//, '')}</dd>
              </div>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="font-display text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Redes y canales</h2>
            <div className="mt-2"><SocialLinks store={store} /></div>
          </div>

          <StoreGalleryLive slug={store.slug} plan={store.plan} seedPhotos={store.photos ?? []} />

          {store.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5" aria-label="Etiquetas">
              {store.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-noche/5 px-3 py-1 text-[11px] font-semibold text-noche/65 dark:bg-white/5 dark:text-papel/65">#{tag}</span>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-noche/10 pt-4 dark:border-white/10">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-noche/40 dark:text-papel/40">
              {tier === 'none' ? 'Perfil registrado — aún sin verificar por administración' : tier === 'physical' ? 'Local físico auditado por Nexo' : 'Verificada por administración de Nexo'}
            </p>
            <ReportFraudButton targetType="store" storeSlug={store.slug} />
          </div>
        </article>

        {/* ── Panel de acción ── */}
        <aside className="flex flex-col gap-4">
          <CouponClaim slug={store.slug} storeName={store.name} />

          <div className="card p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">Contacto directo</h2>
            <p className="mt-1 text-xs text-noche/60 dark:text-papel/60">Al visitar, tu historial se guarda solo en tu dispositivo.</p>
            <div className="mt-4">
              <VisitButtons slug={store.slug} url={store.url} whatsapp={store.whatsapp} name={store.name} />
            </div>
            <div className="mt-3">
              <FavoriteButton slug={store.slug} name={store.name} large />
            </div>
            <div className="mt-3 border-t border-noche/10 pt-4 dark:border-white/10">
              <FollowButton slug={store.slug} />
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-noche/45 dark:text-papel/45">Te avisamos de sus promociones y sorteos</p>
            </div>
          </div>

          <div className="card flex items-start gap-3 border-gold/40 p-5">
            <StoreIcon size={22} className="mt-0.5 shrink-0 text-naranja dark:text-gold" aria-hidden />
            <p className="text-xs leading-relaxed text-noche/75 dark:text-papel/80">
              ¿Te gustaría que este negocio reciba más visitas? Recomienda <strong>Nexo Tiendas</strong>: la red crece cuando nos compartimos.
            </p>
          </div>
        </aside>
      </div>

      <Suspense fallback={null}>
        <RefWelcome />
      </Suspense>

      {/* ── Relacionadas ── */}
      {related.length > 0 && (
        <section aria-labelledby="relacionadas-title" className="mt-12">
          <h2 id="relacionadas-title" className="section-title !text-xl">También en la red</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => <StoreCard key={s.id} store={s} />)}
          </div>
        </section>
      )}
    </div>
  )
}
