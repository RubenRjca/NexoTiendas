// ── Sección "Mini Tienditas · venta por ruta" en el Inicio (web) ──
// Servidor: lista pública de Mini Tienditas activas + acceso a /mini.
import Link from 'next/link'
import { Store, MapPin, CalendarClock, ArrowRight, Sparkles, QrCode, HandCoins, Truck, BadgeCheck, Rocket } from 'lucide-react'
import { serviceClient } from '@/lib/supabase-admin'

export async function MiniTienditasSection() {
  const sb = serviceClient()
  let minis: { slug: string; name: string; tagline: string; zones: string; route_days: string; status: string }[] = []
  if (sb) {
    const { data } = await sb
      .from('mini_stores')
      .select('slug, name, tagline, zones, route_days, status')
      .in('status', ['active', 'en_ruta'])
      .order('created_at', { ascending: false })
      .limit(6)
    minis = data ?? []
  }

  return (
    <section className="web-only relative overflow-hidden border-t border-white/10 bg-noche-800 py-12 text-papel" aria-labelledby="mini-tienditas-title">
      <div aria-hidden className="pointer-events-none absolute right-0 top-0 h-56 w-96 rounded-full bg-gold/5 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* ═ Banner publicitario: Mini Tienditas como producto ═ */}
        <div className="overflow-hidden rounded-3xl border border-gold/35 bg-gradient-to-br from-gold/15 via-noche-800 to-noche shadow-glow">
          <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-5 lg:gap-8">
            <div className="lg:col-span-3">
              <p className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-gold"><Sparkles size={12} aria-hidden /> Mini Tienditas Nexovia</p>
              <h2 id="mini-tienditas-title" className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">La libreta de fiados,<br /><span className="text-gold">reemplazada por tu teléfono.</span></h2>
              <p className="mt-3 max-w-lg text-xs leading-relaxed text-papel/80 sm:text-sm">La extensión ideal para vendedores en ruta, reparto casa por casa, bodeguitas y comercios de cercanía: deja atrás las libretas y tarjetas de cartón. Controla fiados, cobros, rutas y stock con QR y WhatsApp — sin instalar nada aparte: todo vive dentro de Nexo Tiendas.</p>
              <ul className="mt-4 grid grid-cols-1 gap-1.5 text-[11px] font-semibold text-papel/85 min-[480px]:grid-cols-2">
                <li className="flex items-center gap-1.5"><QrCode size={13} className="text-gold" aria-hidden /> Cuenta de tu cliente con código + QR</li>
                <li className="flex items-center gap-1.5"><HandCoins size={13} className="text-gold" aria-hidden /> Fiados y abonos en USD + Bs. (BCV)</li>
                <li className="flex items-center gap-1.5"><Truck size={13} className="text-gold" aria-hidden /> Rutas programadas y stock en ruta</li>
                <li className="flex items-center gap-1.5"><BadgeCheck size={13} className="text-gold" aria-hidden /> Filtro “De hoy” y respaldos .json/.csv</li>
              </ul>
              <div className="mt-5 flex flex-col gap-2 min-[480px]:flex-row">
                <Link href="/publicar#mini-planes" className="btn-gold !py-3 text-[11px]"><Rocket size={15} aria-hidden /> Conoce los planes</Link>
                <Link href="/mini" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-gold/40 px-4 text-[11px] font-extrabold uppercase tracking-wider text-gold transition hover:bg-gold/10"><Store size={15} aria-hidden /> Crea tu Mini Tiendita</Link>
              </div>
              <p className="mt-2 text-[9px] font-semibold uppercase tracking-widest text-papel/45">1er mes gratis · Luego desde $3.00/semana</p>
            </div>
            {/* Mini-mock del panel (decorativo) */}
            <div aria-hidden className="hidden lg:col-span-2 lg:flex lg:items-center">
              <div className="w-full rounded-2xl border border-white/10 bg-noche p-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-gold">Mi Mini Tiendita</span>
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-emerald-400">En ruta</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-[10px] font-semibold">
                  {[
                    ['Cobro hoy · María G. (El Centro)', '$24.00'],
                    ['Entrega hoy · Bodega La Esquina', '$12.50'],
                    ['Pedido web · En espera de stock', '$31.00'],
                  ].map(([t, m]) => (
                    <li key={t} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-papel/85"><span>{t}</span><span className="text-gold">{m}</span></li>
                  ))}
                </ul>
                <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-gold/30 bg-gold/10 px-2.5 py-2 text-[9px] font-bold text-gold"><QrCode size={12} aria-hidden /> QR del cliente: la entrega se confirma en segundos</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-papel/50">Mini Tienditas activas en la red</p>
          <Link href="/mini" className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 px-4 py-2.5 font-display text-[11px] font-extrabold uppercase tracking-wider text-gold transition hover:bg-gold/10">¿Vendes por ruta? <ArrowRight size={14} aria-hidden /></Link>
        </div>

        {minis.length > 0 ? (
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {minis.map((m) => (
              <li key={m.slug}>
                <Link href={`/mini/${m.slug}`} className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-gold/40 hover:bg-white/10">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold"><Store size={22} aria-hidden /></span>
                    <span className="min-w-0">
                      <span className="block truncate font-display text-sm font-extrabold text-white">{m.name}</span>
                      {m.tagline && <span className="block truncate text-[10px] font-semibold text-papel/60">{m.tagline}</span>}
                    </span>
                    {m.status === 'en_ruta' && <span className="ml-auto shrink-0 rounded-full border border-amber-400/40 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-amber-400">En ruta</span>}
                  </div>
                  {m.zones && <p className="mt-3 flex items-start gap-1.5 text-[10px] font-semibold text-papel/65"><MapPin size={11} className="mt-0.5 shrink-0" aria-hidden />{m.zones}</p>}
                  {m.route_days && <p className="mt-1 flex items-start gap-1.5 text-[10px] font-semibold text-papel/55"><CalendarClock size={11} className="mt-0.5 shrink-0" aria-hidden />{m.route_days}</p>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-white/15 px-5 py-6 text-center text-xs text-papel/55">Las primeras Mini Tienditas de la red están por llegar. <Link href="/mini" className="font-bold text-gold underline underline-offset-2 hover:opacity-80">Abre la tuya</Link>.</p>
        )}
      </div>
    </section>
  )
}
