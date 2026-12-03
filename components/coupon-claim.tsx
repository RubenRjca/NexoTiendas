'use client'
// ── v4 · Cupón canjeable en la ficha de la tienda ───────────────
// El visitante ve los cupones vigentes del comercio, obtiene un código
// único (NX-XXXXXXXX) y lo canjea presencialmente. Stock limitado con
// descuento atómico en el servidor y caducidad visible en vivo.
import { useEffect, useMemo, useState } from 'react'
import { Ticket, Timer, Loader2, Store, Check, Copy, Users } from 'lucide-react'
import { COUPON_TYPE_LABEL } from '@/types'
import type { CouponType } from '@/types'

interface Coupon {
  id: string
  storeSlug: string
  type: CouponType
  title: string
  conditions: string | null
  percent: number | null
  stockMode: 'unlimited' | 'limited'
  stockTotal: number | null
  claimedCount: number
  redeemedCount: number
  expiresAt: string
}

interface Issued { code: string; coupon: Coupon }

const fmtRemaining = (iso: string, now: number) => {
  const ms = Date.parse(iso) - now
  if (!Number.isFinite(ms) || ms <= 0) return 'Vencido'
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86_400)
  const h = Math.floor((s % 86_400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (d > 0) return `${d}d ${h}h ${m}m`
  if (h > 0) return `${h}h ${m}m ${sec}s`
  return `${m}m ${sec}s`
}

export function CouponClaim({ slug, storeName }: { slug: string; storeName: string }) {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null)
  const [issued, setIssued] = useState<Issued | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [redeemed, setRedeemed] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    fetch(`/api/coupons/store?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setCoupons(data?.ok && Array.isArray(data.coupons) ? (data.coupons as Coupon[]) : []))
      .catch(() => setCoupons([]))
  }, [slug])

  // Contador de vigencia en vivo
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const live = useMemo(
    () => (coupons ?? []).filter((c) => Date.parse(c.expiresAt) > now && (c.stockMode !== 'limited' || c.claimedCount < Number(c.stockTotal ?? 0))),
    [coupons, now],
  )

  if (coupons === null) return null // silencioso mientras carga
  if (live.length === 0 && !issued) return null

  const claim = async (c: Coupon) => {
    if (busy) return
    setBusy(true); setError(null); setSelected(c.id)
    try {
      const res = await fetch('/api/coupons/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ couponId: c.id }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; code?: string; error?: string } | null
      if (!res.ok || !data?.ok || !data.code) {
        setError(data?.error ?? 'No se pudo emitir el cupón. Intenta de nuevo.')
        return
      }
      setIssued({ code: data.code, coupon: c })
      // Refrescar contadores visibles
      setCoupons((list) => list?.map((x) => (x.id === c.id ? { ...x, claimedCount: x.claimedCount + 1 } : x)) ?? list)
    } catch {
      setError('Error de conexión. Revisa tu red e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const redeem = async () => {
    if (!issued || busy) return
    if (!window.confirm('¿El comercio confirmó la entrega del beneficio? Esto marcará el cupón como canjeado y no podrá reutilizarse.')) return
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/coupons/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: issued.code }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? 'No se pudo canjear el cupón. Intenta de nuevo.')
        return
      }
      setRedeemed(true)
    } catch {
      setError('Error de conexión. Revisa tu red e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const copyCode = async () => {
    if (!issued) return
    try { await navigator.clipboard.writeText(issued.code); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { /* noop */ }
  }

  return (
    <div className="card flex flex-col gap-3 border-gold/40 p-5" aria-label="Cupones disponibles">
      <p className="flex items-center justify-between gap-2 font-display text-sm font-extrabold uppercase tracking-widest text-amber-700 dark:text-gold">
        <span className="inline-flex items-center gap-2"><Ticket size={16} aria-hidden /> Cupones en {storeName}</span>
        {live.length > 0 && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] text-amber-800 dark:text-gold">{live.length}</span>}
      </p>

      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-semibold text-red-700 dark:text-red-400">{error}</p>}

      {issued ? (
        redeemed ? (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center">
            <Check size={30} className="mx-auto text-emerald-600 dark:text-emerald-400" aria-hidden />
            <p className="mt-2 font-display text-base font-extrabold text-emerald-800 dark:text-emerald-300">¡Cupón canjeado!</p>
            <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/80">El comercio validó tu beneficio. ¡Gracias por comprar en la red Nexo!</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-br from-amber-50 to-yellow-100 p-4 text-center dark:from-amber-950/40 dark:to-yellow-950/30">
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-800/80 dark:text-gold/80">Muestra este código en caja</p>
            <p className="mt-2 select-all font-mono text-3xl font-extrabold tracking-[0.18em] text-noche dark:text-gold">{issued.code}</p>
            <button type="button" onClick={copyCode} className="mx-auto mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-700/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 transition hover:bg-amber-500/10 dark:text-amber-300">
              {copied ? <><Check size={11} aria-hidden /> Copiado</> : <><Copy size={11} aria-hidden /> Copiar código</>}
            </button>
            <p className="mt-3 text-xs font-semibold text-noche/80 dark:text-papel/85">{issued.coupon.title}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-gold">
              <Timer size={12} aria-hidden /> Vence en {fmtRemaining(issued.coupon.expiresAt, now)}
            </p>
            <button type="button" onClick={redeem} disabled={busy} className="btn-gold mt-3 w-full !py-2.5 text-xs">
              {busy ? <Loader2 size={14} aria-hidden className="animate-spin" /> : <Store size={14} aria-hidden />}
              Canjear con el comercio
            </button>
            <p className="mt-2 text-[10px] text-noche/50 dark:text-papel/50">Presenta el código; el comercio lo valida y marca el canje. Un solo uso por cupón.</p>
          </div>
        )
      ) : (
        <ul className="flex flex-col gap-2.5">
          {live.map((c) => {
            const remaining = c.stockMode === 'limited' ? Math.max(0, Number(c.stockTotal ?? 0) - c.claimedCount) : null
            return (
              <li key={c.id} className="rounded-2xl border border-noche/10 p-3 dark:border-white/10">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{COUPON_TYPE_LABEL[c.type]}</p>
                    <p className="mt-0.5 text-[13px] font-bold leading-snug text-noche dark:text-white">{c.title}</p>
                    {c.conditions && <p className="mt-1 text-[11px] leading-snug text-noche/65 dark:text-papel/70">{c.conditions}</p>}
                  </div>
                  {c.percent && <span className="shrink-0 rounded-xl bg-gold/20 px-2 py-1 font-display text-sm font-extrabold text-amber-800 dark:text-gold">{c.percent}%</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-noche/10 pt-2 dark:border-white/10">
                  <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-noche/55 dark:text-papel/55">
                    <Timer size={11} aria-hidden /> {fmtRemaining(c.expiresAt, now)}
                    {remaining !== null && (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-gold"><Users size={11} aria-hidden /> {remaining} disponible{remaining === 1 ? '' : 's'}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => claim(c)}
                    disabled={busy && selected === c.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-noche px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-gold transition hover:brightness-125 disabled:opacity-60 dark:bg-gold dark:text-noche"
                  >
                    {busy && selected === c.id ? <Loader2 size={12} aria-hidden className="animate-spin" /> : <Ticket size={12} aria-hidden />}
                    Obtener cupón
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
