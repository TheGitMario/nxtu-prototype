import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { ShippingDetails } from '../types'
import { hasTaxId, neighborhoodLabel, phonePrefix, postalLabel, regionLabel, regionOptions, requiresNeighborhood, requiresPostalCode, requiresTaxId, showsNeighborhood, taxIdLabel, usesHouseNumber } from '../services/shippingCountries'
import { requiresRegion, shippingDraft, formatTaxId, splitStreetNumber, validateShipping } from '../services/shippingDetails'
import ShippingCountryField from './ShippingCountryField'
import { applyPostalMatch, brazilianSampleCeps, formatPostalCode, lookupPostalCode, postalFields, postalLookupKey, type EditedAddress, type PostalMatch } from '../services/shippingLookup'

const fields = {
  country: { name:'country', autoComplete:'shipping country' },
  name: { name:'name', autoComplete:'shipping name' },
  postalCode: { name:'postal-code', autoComplete:'shipping postal-code' },
  addressLines: { name:'street', autoComplete:'shipping address-line1' },
  number: { name:'house-number', autoComplete:'off' },
  extras: { name:'address-line2', autoComplete:'shipping address-line2' },
  neighborhood: { name:'neighborhood', autoComplete:'shipping address-level3' },
  city: { name:'city', autoComplete:'shipping address-level2' },
  region: { name:'state', autoComplete:'shipping address-level1' },
  phone: { name:'tel', autoComplete:'shipping tel' },
  taxId: { name:'tax-id', autoComplete:'off' },
} satisfies Record<keyof ShippingDetails, { name: string; autoComplete: string }>

const detailKeys = Object.keys(fields) as (keyof ShippingDetails)[]
const control = (form: HTMLFormElement, key: keyof ShippingDetails) =>
  form.elements.namedItem(fields[key].name) as HTMLInputElement | HTMLSelectElement

function readDetails(form: HTMLFormElement): ShippingDetails {
  const values = shippingDraft()
  for (const key of detailKeys) values[key] = control(form,key).value
  return values
}

export default function ShippingForm({ saved, santa = false, onSave, onCancel }: {
  saved?: ShippingDetails; santa?: boolean; onSave(details: ShippingDetails): string | null; onCancel(): void
}) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [initial] = useState(() => shippingDraft(saved))
  const [details, setDetails] = useState(initial)
  const lastValues = useRef(initial)
  const edited = useRef<EditedAddress>(Object.fromEntries(postalFields.map(field => [field,!!initial[field]])))
  const phoneEdited = useRef(!!initial.phone)
  const [noNumber, setNoNumber] = useState(initial.number === 'S/N')
  const numberBeforeToggle = useRef(initial.number === 'S/N' ? '' : initial.number)
  const [touched, setTouched] = useState<Partial<Record<keyof ShippingDetails, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [lookup, setLookup] = useState<{ key: string; matches: readonly PostalMatch[]; selected?: number } | null>(null)

  const writeDetails = useCallback((form: HTMLFormElement, values: ShippingDetails) => {
    const changed = detailKeys.some(key => values[key] !== lastValues.current[key])
    for (const key of detailKeys) {
      const field = control(form,key)
      if (field.value !== values[key]) field.value = values[key]
    }
    if (changed) {
      lastValues.current = values
      setDetails(values)
    }
  }, [])

  // Read the mounted controls together. Browser/password-manager autofill can
  // populate multiple controls before emitting an event for any one of them.
  const synchronize = useCallback((form: HTMLFormElement, changedName?: string, split = false) => {
    let next = readDetails(form)
    const previous = lastValues.current
    for (const field of postalFields) {
      if (next[field] !== previous[field] || fields[field].name === changedName) edited.current[field] = true
    }
    if (next.phone !== previous.phone || changedName === fields.phone.name) phoneEdited.current = true
    if (next.country !== previous.country) {
      if (!phoneEdited.current) next.phone = phonePrefix(next.country)
      setTouched(old => ({ ...old, taxId:false, postalCode:false }))
    }
    const key = postalLookupKey(next.country,next.postalCode)
    if (key !== postalLookupKey(previous.country,previous.postalCode)) {
      setLookup(null)
      next = applyPostalMatch(next,edited.current,{})
    }
    if (split && usesHouseNumber(next.country) && !next.number.trim()) {
      const address = splitStreetNumber(next.country,next.addressLines)
      if (address) {
        next = { ...next, ...address }
        edited.current.addressLines = true
      }
    }
    next.postalCode = formatPostalCode(next.country,next.postalCode)
    next.taxId = hasTaxId(next.country) ? formatTaxId(next.country,next.taxId) : ''
    writeDetails(form,next)
    return next
  }, [writeDetails])

  const lookupKey = postalLookupKey(details.country,details.postalCode)
  useEffect(() => {
    if (!lookupKey) return
    const timer = window.setTimeout(() => {
      const form = formRef.current
      if (!form) return
      const current = synchronize(form,undefined,true)
      if (postalLookupKey(current.country,current.postalCode) !== lookupKey) return
      let matches: readonly PostalMatch[] = []
      try {
        matches = lookupPostalCode(current.country,current.postalCode)
      } catch {
        // The form stays available for manual entry.
      }
      setLookup({ key:lookupKey, matches, selected:matches.length === 1 ? 0 : undefined })
      if (matches.length === 1) writeDetails(form,applyPostalMatch(current,edited.current,matches[0]))
    }, 220)
    return () => window.clearTimeout(timer)
  }, [lookupKey, synchronize, writeDetails])

  const choose = (index: number) => {
    const form = formRef.current
    if (!form || !lookup?.matches[index]) return
    const current = synchronize(form,undefined,true)
    if (lookup.key !== postalLookupKey(current.country,current.postalCode)) return
    setLookup({ ...lookup, selected:index })
    writeDetails(form,applyPostalMatch(current,edited.current,lookup.matches[index]))
  }

  const fieldChanged = (event: FormEvent<HTMLFormElement>) => {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
    if (!detailKeys.some(key => fields[key].name === target.name)) return
    setError('')
    synchronize(event.currentTarget,target.name)
  }
  const toggleNumber = (form: HTMLFormElement, checked: boolean) => {
    const number = control(form,'number')
    if (checked) numberBeforeToggle.current = number.value
    number.value = checked ? 'S/N' : numberBeforeToggle.current
    setNoNumber(checked)
    synchronize(form)
  }

  const { country } = details
  const validation = validateShipping(details)
  const fieldError = (key: keyof ShippingDetails) => (submitted || touched[key]) ? validation.errors[key] : undefined
  const visibleLookup = lookupKey && lookup?.key === lookupKey ? lookup : null
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const checked = validateShipping(synchronize(event.currentTarget,undefined,true))
    const invalid = detailKeys.find(key => checked.errors[key])
    if (invalid) {
      if (invalid === 'country') document.getElementById(`${id}-country`)?.focus()
      else control(event.currentTarget,invalid).focus()
      return
    }
    setError(onSave(checked.details) ?? '')
  }

  const input = (key: keyof ShippingDetails, label: string, options: {
    required?: boolean; inputMode?: 'numeric' | 'tel' | 'text'; helper?: string; readOnly?: boolean
  } = {}) => {
    const message = fieldError(key)
    const inputId = `${id}-${fields[key].name}`
    const description = [options.helper && `${inputId}-help`,message && `${inputId}-error`].filter(Boolean).join(' ')
    return <div className="space-field shipping-field">
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} {...fields[key]} required={options.required} readOnly={options.readOnly} maxLength={200}
        type={key === 'phone' ? 'tel' : 'text'} inputMode={options.inputMode}
        aria-invalid={message ? true : undefined} aria-describedby={description || undefined}
        defaultValue={initial[key]} onBlur={event => {
          setTouched(previous => ({ ...previous, [key]:true }))
          if (event.currentTarget.form) synchronize(event.currentTarget.form,undefined,true)
        }} />
      {options.helper && <small id={`${inputId}-help`} className="text-muted">{options.helper}</small>}
      {message && <small id={`${inputId}-error`} className="text-red">{message}</small>}
    </div>
  }
  const regionSelect = (label: string) => {
    const options = regionOptions(country)!, key = 'region' as const
    const message = fieldError(key), selectId = `${id}-${fields[key].name}`
    return <div className="space-field shipping-field">
      <label htmlFor={selectId}>{label}</label>
      <select key={`region-${country}`} id={selectId} {...fields[key]} required defaultValue={options.some(([code]) => code === details.region) ? details.region : ''}
        aria-invalid={message ? true : undefined} aria-describedby={message ? `${selectId}-error` : undefined}
        onBlur={event => { setTouched(previous => ({ ...previous, region:true })); if (event.currentTarget.form) synchronize(event.currentTarget.form) }}>
        <option value="" disabled>Pick one</option>
        {options.map(([code,name]) => <option key={code} value={code}>{name}</option>)}
      </select>
      {message && <small id={`${selectId}-error`} className="text-red">{message}</small>}
    </div>
  }
  const separateNumber = usesHouseNumber(country)
  const postalRequired = requiresPostalCode(country)
  const taxRequired = requiresTaxId(country)

  return <form ref={formRef} className="shipping-form" noValidate onSubmit={submit} onInput={fieldChanged} onChange={fieldChanged}>
    <ShippingCountryField id={`${id}-country`} initialCountry={initial.country} error={fieldError('country')} />
    {!country && <p className="shipping-privacy">Pick a country first. The address fields follow that country’s format.</p>}
    <div className="shipping-form-grid" hidden={!country}>
      <div className="shipping-postal">
        {input('postalCode', country && !postalRequired ? `${postalLabel(country)} (Optional)` : postalLabel(country), {
          required:postalRequired, inputMode:country === 'BR' ? 'numeric' : 'text',
          helper:country && !postalRequired ? 'You can leave this blank.' : country === 'US' ? 'Fills in the city and state.' : undefined,
        })}
        {lookupKey && !visibleLookup && <p className="shipping-lookup-note" role="status">Looking up postal code…</p>}
        {visibleLookup?.matches.length === 0 && <p className="shipping-lookup-note" role="status">
          {country === 'BR' ? 'We couldn’t find that CEP. Enter your address below.' : "Couldn't look up that code. Enter your address below."}
        </p>}
        {country === 'BR' && !visibleLookup?.matches.length && <div className="shipping-lookup-note shipping-cep-samples">
          <span>Try a demo CEP</span>
          {brazilianSampleCeps.map(({ code, city }) => <button key={code} type="button" className="shipping-cep-sample tactile-white"
            aria-label={`Try ${city} CEP ${code}`} onClick={event => {
              const form = event.currentTarget.form
              if (!form) return
              const postal = control(form,'postalCode')
              postal.value = code
              synchronize(form)
              postal.focus({ preventScroll:true })
            }}>{code}</button>)}
        </div>}
        {visibleLookup && visibleLookup.matches.length > 1 && <label className="space-field shipping-choices">
          <span>{country === 'MX' ? 'Choose a colonia' : 'Choose a street'}</span>
          <select value={visibleLookup.selected ?? ''} onChange={event => choose(Number(event.target.value))}>
            <option value="" disabled>Select a match</option>
            {visibleLookup.matches.map((match,index) => <option key={index} value={index}>{[match.neighborhood,match.addressLines,match.city].filter(Boolean).join(' · ')}</option>)}
          </select>
        </label>}
      </div>
      <div className="shipping-full">{input('name','Full name',{required:true})}</div>
      {input('addressLines',separateNumber ? 'Street' : 'Address line 1',{required:true,helper:separateNumber ? undefined : 'Street and number'})}
      <div className="shipping-number" hidden={!separateNumber}>
        {input('number','House / building number',{required:true,readOnly:noNumber})}
        <label><input type="checkbox" checked={noNumber} onChange={event => {
          if (event.currentTarget.form) toggleNumber(event.currentTarget.form,event.currentTarget.checked)
        }} /> No number</label>
      </div>
      {input('extras',separateNumber ? 'Apartment, floor or extras (Optional)' : 'Address line 2 (Optional)')}
      <div className="shipping-field-wrap" hidden={!showsNeighborhood(country)}>{input('neighborhood',requiresNeighborhood(country) ? neighborhoodLabel(country) : `${neighborhoodLabel(country)} (Optional)`,{required:requiresNeighborhood(country)})}</div>
      {input('city',country === 'BR' || country === 'MX' ? 'City / municipality' : 'City',{required:true})}
      {regionOptions(country) ? regionSelect(regionLabel(country)) : input('region',requiresRegion(country) ? regionLabel(country) : `${regionLabel(country)} (Optional)`, {required:requiresRegion(country)})}
      {input('phone','Courier phone',{required:true,inputMode:'tel'})}
      <div hidden={!hasTaxId(country)}>{input('taxId',`${taxIdLabel(country)}${taxRequired ? '' : ' (Optional)'}`,{
        required:taxRequired,inputMode:country === 'BR' || country === 'AR' ? 'numeric' : 'text',
        helper:taxRequired ? 'Required for courier delivery' : undefined,
      })}</div>
    </div>
    {country && <p className="shipping-privacy">{santa ? 'Only shared with your assigned Santa and organizers for shipping. These details stay private.' : 'Private to your Vault checkout and orders. Never shown publicly.'}</p>}
    {error && <p role="alert" className="text-sm text-red">{error}</p>}
    <div className="shipping-actions">
      <button type="submit" className="primary-button min-h-11 px-4 text-sm font-semibold">Save address</button>
      <button type="button" onClick={onCancel} className="min-h-11 px-3 text-sm">Not now</button>
    </div>
  </form>
}
