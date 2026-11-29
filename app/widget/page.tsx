import type { Metadata } from 'next'
import { Network, Code2, MousePointerClick, ShieldCheck, ExternalLink } from 'lucide-react'
import { CopyBlock } from '@/components/copy-block'
import { SITE_URL } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Widget Red Nexo Tiendas — para tu web',
  description: 'Copia una sola vez: pega el badge de Nexo Tiendas en el pie de tu web o tienda y todos tus clientes descubrirán el resto de la red. Sin JavaScript, sin costo, efecto red.',
  alternates: { canonical: '/widget' },
}

const SNIPPET = `<!-- Widget Red Nexo Tiendas — pegar antes de </body> -->
<a href="${SITE_URL}/?utm_source=widget&utm_medium=footer-red"
   target="_blank" rel="noopener noreferrer"
   aria-label="Descarga Nexo Tiendas — la red del comercio local venezolano"
   style="display:inline-flex;align-items:center;gap:10px;padding:10px 16px;border-radius:14px;background:#0A1633;color:#ECF0F1;text-decoration:none;font-family:'Montserrat',system-ui,sans-serif;font-size:13px;font-weight:700;line-height:1.25;border:1px solid rgba(241,196,15,.35)">
  <img src="${SITE_URL}/icons/icon-192.png" alt="Logo de Nexo Tiendas" width="34" height="34" loading="lazy" style="width:34px;height:34px;border-radius:8px" />
  <span><span style="color:#F1C40F">NEXO TIENDAS</span><br />Descarga la app: todas las tiendas y<br />servicios de la red, en un solo lugar</span>
</a>`

export default function WidgetPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold"><Network size={14} aria-hidden /> Efecto red</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white sm:text-4xl">Widget Red Nexo Tiendas</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-noche/80 dark:text-papel/85">
        Cada tienda creada por nuestra plataforma lleva este badge en su pie de página. Cuando alguien lo toca,
        abre (o instala) <strong>Nexo Tiendas</strong> y descubre a todas las demás tiendas y servicios de la red.
        Tú traes clientes a la red — la red te trae clientes a ti.
      </p>

      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { n: '1', title: 'Copia', desc: 'Un badge HTML puro: sin JavaScript, sin cookies, sin peso.' },
          { n: '2', title: 'Pega', desc: 'En el pie (footer) de tu web o tienda, antes de </body>.' },
          { n: '3', title: 'Crece', desc: 'Cada visita tuya alimenta la red… y la red te devuelve visitas.' },
        ].map(({ n, title, desc }) => (
          <li key={n} className="card p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 font-display text-base font-extrabold text-naranja dark:text-gold">{n}</span>
            <p className="mt-2 font-display text-sm font-bold text-noche dark:text-white">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-noche/65 dark:text-papel/70">{desc}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8">
        <CopyBlock code={SNIPPET} label="Badge horizontal (recomendado)" />
      </div>

      {/* Vista previa en vivo */}
      <div className="card mt-6 p-6">
        <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55"><MousePointerClick size={14} aria-hidden /> Así se verá en tu web</p>
        <div className="mt-4 rounded-2xl border border-dashed border-noche/20 bg-white p-6 text-center dark:border-white/15 dark:bg-noche-800">
          <a href={`${SITE_URL}/?utm_source=widget-preview&utm_medium=widget-page`} target="_blank" rel="noopener noreferrer"
             className="inline-flex items-center gap-2.5 rounded-2xl border border-gold/40 bg-noche px-4 py-2.5 text-left font-display text-[12px] font-bold leading-snug text-papel transition hover:brightness-125">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="Logo de Nexo Tiendas" width={34} height={34} className="h-8 w-8 rounded-lg" />
            <span><span className="text-gold">NEXO TIENDAS</span><br />Descarga la app: todas las tiendas y<br />servicios de la red, en un solo lugar</span>
          </a>
          <p className="mt-3 text-[10px] text-noche/45 dark:text-papel/45">Vista previa real · también disponible en <a href="/widget-red-nexo.html" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-naranja dark:hover:text-gold">widget-red-nexo.html <ExternalLink size={10} className="inline" aria-hidden /></a></p>
        </div>
      </div>

      {/* Garantías */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-noche/10 p-5 dark:border-white/10">
          <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-500" aria-hidden />
          <p className="text-xs leading-relaxed text-noche/75 dark:text-papel/80"><strong>Seguro por diseño.</strong> HTML + CSS inline, sin JavaScript ni cookies de terceros. No puede romper tu web ni robar datos de tus clientes.</p>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-noche/10 p-5 dark:border-white/10">
          <Code2 size={20} className="mt-0.5 shrink-0 text-sky-500" aria-hidden />
          <p className="text-xs leading-relaxed text-noche/75 dark:text-papel/80"><strong>Portátil.</strong> Funciona en cualquier CMS o constructor (WordPress, Tiendanube, Shopify, Wix, HTML puro): pegar y listo.</p>
        </div>
      </div>
    </div>
  )
}
