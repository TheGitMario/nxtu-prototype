import { useEffect, useState } from 'react'
import type { ShippingDetails } from '../types'
import { shippingCountryName, taxIdLabel } from '../services/shippingCountries'
import { shippingLines } from '../services/shippingDetails'

export default function SavedShippingDetails({ details }: { details: ShippingDetails }) {
  const [feedback, setFeedback] = useState<{ label: string; success: boolean } | null>(null)
  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 1700)
    return () => window.clearTimeout(timer)
  }, [feedback])
  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback({ label, success:true })
    } catch {
      setFeedback({ label, success:false })
    }
  }
  const copyButton = (label: string, value: string) => <button type="button"
    className="shipping-copy tactile-white" aria-label={`Copy ${label}`} onClick={() => void copy(label,value)}>
    {feedback?.label === label && feedback.success ? 'Copied' : 'Copy'}
  </button>
  const tax = taxIdLabel(details.country)
  const fields = [
    ['Name', details.name], ['Street', details.addressLines], ['House / building number', details.number],
    ['Apartment or extras', details.extras], ['Neighborhood', details.neighborhood], ['City / municipality', details.city],
    ['State / region', details.region], ['Postal code', details.postalCode], ['Country', shippingCountryName(details.country)],
    ['Courier phone', details.phone], [tax, details.taxId],
  ]
  return <section className="saved-shipping" aria-label="Saved shipping details">
    <div className="saved-shipping-address">
      <strong>Full address</strong>{copyButton('full address',shippingLines(details).join('\n'))}
    </div>
    <dl>{fields.filter(([,value]) => !!value).map(([label,value]) => <div key={label}>
      <dt>{label}</dt><dd>{value}{copyButton(label,value)}</dd>
    </div>)}</dl>
    <p role="status" className="shipping-copy-status">{feedback && (feedback.success ? `Copied ${feedback.label}.` : 'Could not copy. Select the text to copy it manually.')}</p>
  </section>
}
