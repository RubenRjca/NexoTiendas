// ── Sección "Mini Tienditas · venta por ruta" en el Inicio (web) ──
// Servidor: lista pública de Mini Tienditas activas + acceso a /mini.
import Link from 'next/link'
import { Store, MapPin, CalendarClock, ArrowRight, Sparkles } from 'lucide-react'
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
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-gold"><Sparkles size={12} aria-hidden /> Mini Tienditas Nexovia</p>
            <h2 id="mini-tienditas-title" className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">El comercio de tu barrio,<br className="hidden sm:block" /> en ruta y con fiado.</h2>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-papel/70 sm:text-sm">Vendedores ambulantes, reparto casa por casa y bodeguitas con fiado semanal o quincenal. Consulta tu cuenta con un simple código, sin registrarte.</p>
          </div>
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
