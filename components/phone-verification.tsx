'use client'
// ── Confirmación de número celular (estructura lista, API pendiente) ──
// Para activar SMS reales en Supabase:
//   1) En Supabase → Authentication → Providers → Phone, activa el proveedor
//      y conecta Twilio (Account SID, Auth Token, número emisor).
//   2) En la base de datos, phone_otp quedará gestionado por Auth automáticamente.
// Mientras tanto, el envío/verificación responde con el error real del proveedor;
// nunca simula un envío exitoso.
import { useState } from 'react'
import { Loader2, Send, ShieldCheck, AlertCircle, Smartphone } from 'lucide-react'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import { sanitizeText } from '@/lib/validation'

/** Normaliza a formato E.164 para Venezuela (+58…). */
export function normalizeVePhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('58') && cleaned.length === 12) return `+${cleaned}`
  if (cleaned.startsWith('0') && cleaned.length === 11) return `+58${cleaned.slice(1)}`
  if (cleaned.length === 10) return `+58${cleaned}`
  return `+58${cleaned}`
}

type Props = {
  phone: string
  onPhoneChange: (value: string) => void
  /** Motivos: desactiva el bloque (por ejemplo, en login). */
  idPrefix?: string
  disabled?: boolean
  label?: string
}

export function PhoneVerification({ phone, onPhoneChange, idPrefix = 'phone', disabled = false, label = 'Celular / WhatsApp *' }: Props) {
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [sent, setSent] = useState(false)
  const [code, setCode] = useState('')
  const [verified, setVerified] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)

  const phoneValid = /^\+58\d{10}$/.test(normalizeVePhone(phone))
  const e164 = normalizeVePhone(phone)

  const sendCode = async () => {
    if (sending || !phoneValid) return
    setSending(true); setNotice(null); setIsError(false)
    if (!isSupabaseConfigured) {
      setNotice('Envío por SMS pendiente de conectar (estructura lista en Supabase + Twilio). Tu número quedará como dato de contacto.')
      setSending(false); setSent(true); return
    }
    try {
      const sb = getSupabaseBrowser()
      if (!sb) throw new Error('Supabase no disponible')
      const { error } = await sb.auth.signInWithOtp({ phone: e164 })
      if (error) throw error
      setSent(true)
      setNotice('Código enviado por SMS. Revisa tu celular.')
    } catch (err) {
      setIsError(true)
      const msg = err instanceof Error ? err.message : 'No pudimos enviar el código'
      setNotice(`Envío pendiente de activar (falta conectar el proveedor SMS). Detalle: ${msg}`)
      setSent(true) // deja abierto el campo de código para cuando esté activo
    } finally {
      setSending(false)
    }
  }

  const confirmCode = async () => {
    if (verifying || !sent || code.trim().length < 4) return
    setVerifying(true); setNotice(null); setIsError(false)
    if (!isSupabaseConfigured) {
      setIsError(true)
      setNotice('La verificación se activará al conectar el proveedor SMS. Tu registro continuará sin bloquearse.')
      setVerifying(false); return
    }
    try {
      const sb = getSupabaseBrowser()
      if (!sb) throw new Error('Supabase no disponible')
      const { error } = await sb.auth.verifyOtp({ phone: e164, token: code.trim(), type: 'sms' })
      if (error) throw error
      setVerified(true)
      setNotice('Celular confirmado con éxito.')
    } catch (err) {
      setIsError(true)
      const msg = err instanceof Error ? err.message : 'Código inválido o vencido'
      setNotice(msg)
    } finally {
      setVerifying(false)
    }
  }

  if (verified) {
    return (
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
        <p className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400"><ShieldCheck size={15} aria-hidden /> Celular confirmado: <span className="tabular-nums">{e164}</span></p>
      </div>
    )
  }

  return (
    <div>
      <label htmlFor={`${idPrefix}-cel`} className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">
        {label}
        <span className="ml-2 normal-case font-semibold text-noche/40 dark:text-papel/40">se confirmará por SMS</span>
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Smartphone size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/35 dark:text-papel/40" />
          <input
            id={`${idPrefix}-cel`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => { onPhoneChange(sanitizeText(e.target.value, 30)); setNotice(null); setSent(false); setCode('') }}
            placeholder="0412-5550100"
            maxLength={20}
            disabled={disabled || sending}
            aria-label="Número de celular"
            className="input-base pl-11"
          />
        </div>
        <button
          type="button"
          onClick={sendCode}
          disabled={!phoneValid || sending || disabled}
          className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-xl border border-gold/60 bg-gold/10 px-3 font-display text-[11px] font-extrabold text-naranja transition hover:bg-gold/20 disabled:opacity-50 dark:text-gold"
        >
          {sending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Send size={14} aria-hidden />}
          <span className="hidden sm:inline">{sent ? 'Reenviar' : 'Enviar código'}</span>
          <span className="sm:hidden">Enviar</span>
        </button>
      </div>

      {sent && (
        <div className="mt-2 flex gap-2">
          <input
            id={`${idPrefix}-codigo`}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Código SMS (6 dígitos)"
            maxLength={6}
            aria-label="Código de confirmación enviado por SMS"
            className="input-base min-w-0 flex-1 tracking-[0.3em] tabular-nums"
          />
          <button
            type="button"
            onClick={confirmCode}
            disabled={code.trim().length < 4 || verifying}
            className="btn-gold shrink-0 !px-4 !py-0 text-xs"
          >
            {verifying ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <ShieldCheck size={14} aria-hidden />}
            Confirmar
          </button>
        </div>
      )}
      {notice && (
        <p role="status" className={`mt-1.5 flex items-start gap-1.5 text-[10px] leading-snug ${isError ? 'text-amber-700 dark:text-amber-400' : 'text-noche/60 dark:text-papel/60'}`}>
          {isError && <AlertCircle size={12} className="mt-0.5 shrink-0" aria-hidden />}
          <span>{notice}</span>
        </p>
      )}
    </div>
  )
}
