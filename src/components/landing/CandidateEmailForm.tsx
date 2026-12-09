import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckIcon } from '../icons'

const resendWait = 30_000
const rateWindow = 10 * 60_000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const confirmation = 'Check your inbox. If your recruiter added this email, a link is on its way.'
const errors = {
  format: 'That doesn’t look like an email. Check for typos.',
  offline: 'You’re offline. Check your connection and try again.',
  limit: 'Too many tries. Try again in 10 minutes.',
} as const

type RequestState = 'idle' | 'sending' | 'sent' | keyof typeof errors

export default function CandidateEmailForm({ renew = false, onRequest }: { renew?: boolean; onRequest?(email: string): void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<RequestState>('idle')
  const [resendAt, setResendAt] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const requests = useRef<number[]>([])
  const pending = useRef<number | undefined>(undefined)
  const field = useRef<HTMLInputElement>(null)
  const sending = state === 'sending'
  const justSent = seconds > 27
  const error = state in errors ? errors[state as keyof typeof errors] : ''
  const label = justSent ? 'Sent' : seconds > 0 ? `Send again · ${seconds}` :
    resendAt ? 'Send again' : renew ? 'Send a new link' : 'Send link'

  useEffect(() => () => window.clearTimeout(pending.current), [])
  useEffect(() => {
    if (!resendAt) return
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000))
      setSeconds(remaining)
      if (!remaining) window.clearInterval(interval)
    }, 250)
    return () => window.clearInterval(interval)
  }, [resendAt])

  function requestLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const now = Date.now()
    if (pending.current !== undefined || now < resendAt) return

    const normalized = email.trim().toLowerCase()
    if (!normalized) return
    setEmail(normalized)
    if (!emailPattern.test(normalized) || field.current?.validity.typeMismatch) {
      setState('format')
      field.current?.focus({ preventScroll: true })
      return
    }
    if (!navigator.onLine) {
      setState('offline')
      return
    }
    requests.current = requests.current.filter(time => now - time < rateWindow)
    if (requests.current.length >= 5) {
      setState('limit')
      return
    }
    requests.current.push(now)
    setState('sending')
    // The public preview uses the same completion path for every address.
    pending.current = window.setTimeout(() => {
      pending.current = undefined
      onRequest?.(normalized)
      setSeconds(resendWait / 1000)
      setResendAt(Date.now() + resendWait)
      setState('sent')
    }, 700)
  }

  return <form className="door candidate-door" id="candidate" aria-labelledby="candidate-door-title" noValidate onSubmit={requestLink}>
    {renew ? <h2 id="candidate-door-title">Request a fresh link</h2> : <h3 id="candidate-door-title">I’m a candidate</h3>}
    <p>{renew ? 'Use the email address your recruiter added.' :
      'Your recruiter added your email? Enter it to get a sign-in link and explore X-Team.'}</p>
    <label htmlFor="candidate-email" className="label">Your email</label>
    <div className="candidate-fields">
      <input ref={field} id="candidate-email" type="email" inputMode="email" value={email} placeholder="you@email.com"
        autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} readOnly={sending}
        aria-describedby={state === 'sent' ? 'candidate-message candidate-help' : 'candidate-message'} aria-invalid={state === 'format'} data-shake={state === 'format' || undefined}
        onChange={event => {
          setEmail(event.target.value)
          setState('idle')
        }} />
      <button className="key-button" type="submit" disabled={!email.trim() || sending || seconds > 0}
        data-sent={justSent || undefined} aria-label={sending ? 'Sending link' : undefined}>
        {sending ? <span className="spinner" aria-hidden="true" /> : <>{justSent && <CheckIcon size={16} />}{label}</>}
      </button>
    </div>
    <div className="candidate-message" id="candidate-message" role="status" aria-live="polite" aria-atomic="true" data-error={!!error || undefined}>
      {sending && <span className="sr-only">Sending link.</span>}
      {error}
      {state === 'sent' && <strong>{confirmation}</strong>}
    </div>
    {state === 'sent' && <small id="candidate-help">It works for 24 hours. Nothing there? Check spam or ask your recruiter which email they used.</small>}
  </form>
}
