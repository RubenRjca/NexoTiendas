// ── Paginita pública de la Mini Tiendita (ultra ligera) ───────────
// Logo de la red + banner del emprendimiento + catálogo con USD/Bs (BCV)
// + zonas/días + portal de consulta por código (sin cuenta).
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { cache } from 'react'
import { Store, MapPin, CalendarClock, ShieldCheck, Sparkles } from 'lucide-react'
import { serviceClient } from '@/lib/supabase-admin'
import { getBcvRate, bsFromUsd } from '@/lib/bcv'
import { MiniConsultaBox } from '@/components/mini/MiniConsultaBox'

export const dynamic = 'force-dynamic'

interface PageProps { params: { slug: string } }

// Compartida entre generateMetadata y la página (React cache: 1 consulta)
const getStore = cache(async (slug: string) => {
  const sb = serviceClient()
  if (!sb) return null
  const { data } = await sb
    .from('mini_stores')
    .select('id, slug, name, tagline, description, status, zones, route_days')
    .eq('slug', slug)
    .maybeSingle()
  return data ?? null
})

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const store = await getStore(params.slug)
  if (!store) notFound() // 404 real, con status antes del streaming
  const name = String(store.name)
  return {
    title: `${name} — Mini Tienditas Nexovia`,
    description: `${name}: venta por ruta y fiado. Catálogo con precios en USD y Bs. (BCV) y consulta de tu cuenta con un código.`,
    alternates: { canonical: `/mini/${params.slug}` },
  }
}

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: 'Activo', cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-400' },
  en_ruta: { label: 'En ruta', cls: 'border-amber-400/50 bg-amber-500/15 text-amber-400' },
  paused: { label: 'Pausada', cls: 'border-white/20 bg-white/10 text-papel/60' },
}

export default async function MiniStorePage({ params }: PageProps) {
  const sb = serviceClient()
  if (!sb) notFound()
  const store = await getStore(params.slug)
  if (!store) notFound()

  const [{ data: products }, bcv] = await Promise.all([
    sb.from('mini_products').select('id, name, price_usd, unit').eq('store_id', store.id).eq('active', true).order('position').order('created_at'),
    getBcvRate(),
  ])
  const status = STATUS[String(store.status)] ?? STATUS.active
  const rate = bcv.rate

  return (
    <div className="min-h-screen bg-noche text-papel">
      {/* Barra superior: logo de la red + etiqueta de la sección */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-lockup.png" alt="Nexo Tiendas — logotipo oficial" width={1202} height={646} className="brand-lockup h-9 w-auto" />
          <p className="text-[8px] font-bold uppercase leading-tight tracking-[0.28em] text-gold min-[420px]:text-[9px]">Mini<br />tienditas<br className="min-[420px]:hidden" /> Nexovia</p>
        </div>
      </div>

      {/* Banner del emprendimiento */}
      <header className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-noche-800 via-noche to-black">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-48 w-72 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative mx-auto max-w-3xl px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/30 bg-gold/15 text-gold"><Store size={28} aria-hidden /></span>
            <span className={`rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] ${status.cls}`}>{status.label}</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl">{store.name}</h1>
          {store.tagline && <p className="mt-2 text-sm font-semibold text-papel/75">{store.tagline}</p>}
          {store.description && <p className="mt-1 max-w-xl text-xs leading-relaxed text-papel/60">{store.description}</p>}
          <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-semibold">
            {store.zones && <span className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-papel/80"><MapPin size={12} className="text-gold" aria-hidden /> {store.zones}</span>}
            {store.route_days && <span className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-papel/80"><CalendarClock size={12} className="text-gold" aria-hidden /> {store.route_days}</span>}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        {/* Catálogo (USD + Bs. a tasa BCV) */}
        <section aria-labelledby="catalogo-title">
          <div className="flex items-end justify-between gap-2">
            <h2 id="catalogo-title" className="font-display text-xs font-extrabold uppercase tracking-[0.25em] text-papel/60">Catálogo</h2>
            {rate != null && <p className="text-[9px] font-semibold uppercase tracking-widest text-papel/45">Bs. a tasa BCV {bcv.officialDate ?? ''}{bcv.stale ? ' · respaldo' : ''}</p>}
          </div>
          {products && products.length > 0 ? (
            <ul className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {products.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-white">{p.name}</span>
                    {p.unit && <span className="block text-[9px] font-semibold text-papel/50">por {p.unit}</span>}
                    <span className="block text-[9px] font-semibold text-papel/45">{bsFromUsd(Number(p.price_usd), rate)}</span>
                  </span>
                  <span className="shrink-0 font-display text-base font-extrabold text-gold">${Number(p.price_usd).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-2xl border border-dashed border-white/15 px-4 py-5 text-center text-[11px] text-papel/55">El vendedor aún no publicó productos. Pregunta por la ruta, ¡o consulta tu cuenta abajo!</p>
          )}
        </section>

        {/* Portal de consulta por código */}
        <MiniConsultaBox />

        <p className="flex items-center justify-center gap-1.5 text-center text-[9px] font-semibold uppercase tracking-widest text-papel/35">
          <ShieldCheck size={11} aria-hidden /> Mini Tiendita verificada dentro de <Link href="/" className="underline decoration-gold/40 underline-offset-2 hover:text-gold">Nexo Tiendas</Link> · el fiado es acuerdo entre vendedor y cliente
        </p>
        <p className="flex items-center justify-center gap-1.5 text-center text-[9px] font-semibold text-papel/35"><Sparkles size={10} aria-hidden /> ¿Vendes por ruta? Abre tu Mini Tiendita en <Link href="/mini" className="text-gold underline underline-offset-2 hover:opacity-80">nexotiendas.vercel.app/mini</Link></p>
      </main>
    </div>
  )
}
