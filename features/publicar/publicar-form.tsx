'use client'
// ── Formulario "Publicar mi tienda": validación en tiempo real ───
import { useState, type ChangeEvent } from 'react'
import { CheckCircle2, Loader2, Send, AlertCircle, MessageCircle, Gift } from 'lucide-react'
import { validateLead, type FieldErrors } from '@/lib/validation'
import { PhoneVerification } from '@/components/phone-verification'
import { VE_LOCATIONS, VE_STATES, PLANS, whatsappLink } from '@/lib/constants'
import type { LeadInput, Plan } from '@/types'

type FormState = {
  businessName: string
  businessType: string
  state: string
  city: string
  phone: string
  website: string
  plan: Plan
  message: string
  hasWebPlan: boolean
}

const INITIAL: FormState = {
  businessName: '', businessType: '', state: '', city: '', phone: '', website: '', plan: 'destacado', message: '', hasWebPlan: false,
}

export function PublicarForm() {
  const [form, setForm] = useState<FormState>(INITIAL)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [serverError, setServerError] = useState<string | null>(null)

  const cities = form.state ? (VE_LOCATIONS[form.state] ?? []) : []

  const fieldError = (field: keyof FormState) => (touched[field] ? errors[field] : undefined)

  const onChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const next = { ...form, [name]: value }
    if (name === 'state') next.city = ''
    setForm(next)
    setTouched((t) => ({ ...t, [name]: true }))
    if (touched[name]) {
      const v = validateLead(next)
      setErrors((prev) => ({ ...prev, ...v.errors, [name]: v.errors[name] }))
      if (!v.errors[name]) setErrors((prev) => { const { [name]: _drop, ...rest } = prev; return rest })
    }
  }

  const onBlur = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target
    setTouched((t) => ({ ...t, [name]: true }))
    const v = validateLead(form)
    setErrors((prev) => {
      const nextErrors = { ...prev }
      if (v.errors[name]) nextErrors[name] = v.errors[name]
      else delete nextErrors[name]
      return nextErrors
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return // previene doble clic / envíos múltiples
    const v = validateLead({ ...form, originType: form.hasWebPlan ? 'web_client' : 'app_direct' })
    if (!v.ok) {
      setErrors(v.errors)
      setTouched(Object.fromEntries(Object.keys(INITIAL).map((k) => [k, true])))
      return
    }
    setStatus('sending')
    setServerError(null)
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(v.value as LeadInput),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error ?? 'No pudimos registrar tu solicitud. Intenta de nuevo en un momento.')
      }
      setStatus('success')
    } catch (err) {
      setStatus('error')
      setServerError(err instanceof Error ? err.message : 'Error de conexión. Revisa tu internet e inténtalo de nuevo.')
    }
  }

  if (status === 'success') {
    const waText = `Hola Nexo Tiendas 👋 Quiero publicar mi negocio:\n• Negocio: ${form.businessName}\n• Rubro/oficio: ${form.businessType}\n• Ubicación: ${form.city}, ${form.state}\n• Teléfono: ${form.phone}\n• Plan de interés: ${PLANS[form.plan].label}`
    return (
      <div role="status" className="card flex flex-col items-center gap-4 border-emerald-500/40 p-8 text-center">
        <CheckCircle2 size={52} className="text-emerald-500" aria-hidden />
        <h3 className="font-display text-2xl font-extrabold text-noche dark:text-white">¡Solicitud recibida!</h3>
        <p className="max-w-md text-sm leading-relaxed text-noche/75 dark:text-papel/80">
          Nuestro equipo comercial te contactará en horario hábil para activar tu vitrina en la red. Mientras tanto, puedes escribirnos directo:
        </p>
        <a href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer" className="btn-gold">
          <MessageCircle size={18} aria-hidden /> Continuar por WhatsApp
        </a>
        <button type="button" onClick={() => { setForm(INITIAL); setTouched({}); setErrors({}); setStatus('idle') }} className="text-xs font-semibold text-noche/55 underline underline-offset-4 hover:text-naranja dark:text-papel/55">
          Enviar otra solicitud
        </button>
      </div>
    )
  }

  const inputCls = (name: keyof FormState) => `input-base ${fieldError(name) ? 'input-error' : ''}`
  const err = (name: keyof FormState) =>
    fieldError(name) ? (
      <p className="field-error" role="alert"><AlertCircle size={12} aria-hidden /> {fieldError(name)}</p>
    ) : null

  return (
    <form onSubmit={submit} noValidate className="card p-6 sm:p-7" aria-label="Formulario para publicar tu tienda">
      <h3 className="font-display text-xl font-extrabold text-noche dark:text-white">Solicita tu publicación</h3>
      <p className="mt-1 text-xs text-noche/60 dark:text-papel/60">Validamos en tiempo real. Te respondemos en horario hábil.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="businessName" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Nombre del negocio *</label>
          <input id="businessName" name="businessName" value={form.businessName} onChange={onChange} onBlur={onBlur} autoComplete="organization" placeholder="Ej.: Viste Bien" className={inputCls('businessName')} aria-invalid={Boolean(fieldError('businessName'))} maxLength={120} />
          {err('businessName')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="businessType" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Tipo de comercio u oficio *</label>
          <input id="businessType" name="businessType" value={form.businessType} onChange={onChange} onBlur={onBlur} placeholder="Ej.: arepería, repuestos de moto, electricista…" className={inputCls('businessType')} aria-invalid={Boolean(fieldError('businessType'))} maxLength={80} />
          {err('businessType')}
        </div>
        <div>
          <label htmlFor="state" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Estado *</label>
          <select id="state" name="state" value={form.state} onChange={onChange} onBlur={onBlur} className={inputCls('state')} aria-invalid={Boolean(fieldError('state'))}>
            <option value="">Selecciona…</option>
            {VE_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {err('state')}
        </div>
        <div>
          <label htmlFor="city" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Ciudad *</label>
          <input id="city" name="city" list="ciudades-sugeridas" value={form.city} onChange={onChange} onBlur={onBlur} placeholder="Ej.: Barquisimeto" className={inputCls('city')} aria-invalid={Boolean(fieldError('city'))} maxLength={80} />
          <datalist id="ciudades-sugeridas">{cities.map((c) => <option key={c} value={c} />)}</datalist>
          {err('city')}
        </div>
        <div className="sm:col-span-2">
          <PhoneVerification
            idPrefix="publicar"
            label="Teléfono / WhatsApp *"
            phone={form.phone}
            onPhoneChange={(v) => {
              const next = { ...form, phone: v }
              setForm(next)
              setTouched((t) => ({ ...t, phone: true }))
              const val = validateLead(next)
              setErrors((prev) => {
                if (val.errors.phone) return { ...prev, ...val.errors, phone: val.errors.phone }
                const { phone: _drop, ...rest } = { ...prev, ...val.errors }
                return rest
              })
            }}
          />
          {err('phone')}
        </div>
        <div>
          <label htmlFor="website" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Tu web (opcional)</label>
          <input id="website" name="website" type="url" inputMode="url" autoComplete="url" value={form.website} onChange={onChange} onBlur={onBlur} placeholder="https://…" className={inputCls('website')} aria-invalid={Boolean(fieldError('website'))} maxLength={300} />
          {err('website')}
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Plan de interés *</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Plan">
            {(['basico', 'destacado', 'vip'] as Plan[]).map((p) => (
              <label key={p} className={`cursor-pointer rounded-xl border px-3 py-3 text-center transition ${form.plan === p ? 'border-gold bg-gold/15 ring-2 ring-gold' : 'border-noche/15 hover:border-gold dark:border-white/15'}`}>
                <input type="radio" name="plan" value={p} checked={form.plan === p} onChange={onChange} className="sr-only" />
                <span className="block font-display text-sm font-extrabold text-noche dark:text-white">{PLANS[p].label}</span>
                <span className="mt-0.5 block text-[11px] font-bold text-naranja dark:text-gold">${PLANS[p].monthlyUsd}/mes</span>
              </label>
            ))}
          </div>
          {err('plan')}
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
            <input
              type="checkbox"
              name="hasWebPlan"
              checked={form.hasWebPlan}
              onChange={(e) => setForm((f) => ({ ...f, hasWebPlan: e.target.checked }))}
              className="mt-0.5 h-5 w-5 accent-emerald-500"
            />
            <span className="text-xs font-semibold leading-snug text-emerald-900 dark:text-emerald-200">
              <Gift size={13} className="mr-1 inline" aria-hidden /> <strong>Tengo plan de página web con Nexo</strong> — entro <strong>GRATIS</strong> a la app y heredo el destaque y el límite de fotos de mi plan web (Básico 2 · Destacado 5 · VIP 12).
            </span>
          </label>
        </fieldset>
        <div className="sm:col-span-2">
          <label htmlFor="message" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Mensaje (opcional)</label>
          <textarea id="message" name="message" rows={3} value={form.message} onChange={onChange} onBlur={onBlur} placeholder="Cuéntanos qué vendes y qué esperas de la red…" className="input-base" maxLength={600} />
        </div>
      </div>

      {status === 'error' && serverError && (
        <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
          <AlertCircle size={16} aria-hidden /> {serverError}
        </p>
      )}

      <button type="submit" disabled={status === 'sending'} className="btn-gold mt-5 w-full" aria-busy={status === 'sending'}>
        {status === 'sending'
          ? (<><Loader2 size={18} className="animate-spin" aria-hidden /> Enviando…</>)
          : (<><Send size={18} aria-hidden /> Enviar solicitud</>)}
      </button>
      <p className="mt-2 text-center text-[10px] leading-relaxed text-noche/50 dark:text-papel/50">
        Al enviar aceptas que te contactemos por WhatsApp o llamada al número indicado. No compartimos tus datos con terceros.{' '}
        <strong>Toda solicitud entra “En revisión” y se publica solo tras aprobación de administración.</strong> Consulta los{' '}
        <a href="/terminos" className="font-semibold text-naranja underline underline-offset-2 hover:no-underline dark:text-gold">Términos y Condiciones</a>{' '}
        y la{' '}
        <a href="/seguridad" className="font-semibold text-naranja underline underline-offset-2 hover:no-underline dark:text-gold">Política de Seguridad</a>.
      </p>
    </form>
  )
}
