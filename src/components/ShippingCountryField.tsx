import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { findShippingCountries, shippingCountryCode, shippingCountryName } from '../services/shippingCountries'

/** One searchable country field: type to filter, pick with the mouse or the arrow keys and Enter.
 * The chosen code lives in a hidden input named "country", so the form reads it like any other field. */
export default function ShippingCountryField({ id, initialCountry, error }: {
  id: string; initialCountry: string; error?: string
}) {
  const listId = useId()
  const hidden = useRef<HTMLInputElement>(null)
  const activeOption = useRef<HTMLLIElement>(null)
  const [code, setCode] = useState(initialCountry)
  const [text, setText] = useState(initialCountry ? shippingCountryName(initialCountry) : '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const typed = text !== (code ? shippingCountryName(code) : '')
  const results = open ? findShippingCountries(typed ? text : '') : []
  const selected = results[active]

  useLayoutEffect(() => {
    const option = activeOption.current, list = option?.parentElement
    if (!option || !list) return
    const row = option.getBoundingClientRect(), viewport = list.getBoundingClientRect()
    if (row.top < viewport.top) list.scrollTop += row.top - viewport.top
    else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom
  }, [active])

  const choose = (next: string) => {
    setCode(next); setText(shippingCountryName(next)); setOpen(false); setActive(-1)
    const field = hidden.current
    if (!field || field.value === next) return
    field.value = next
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const settle = () => {
    // Autofill, or a typed exact name or code, picks the country; anything else goes back to the last pick.
    const matches = findShippingCountries(text)
    const exact = shippingCountryCode(text) || (matches.length === 1 ? matches[0].code : '')
    if (typed && exact) choose(exact)
    else { setText(code ? shippingCountryName(code) : ''); setOpen(false); setActive(-1) }
  }
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) { setOpen(true); return }
      if (!results.length) return
      if (event.key === 'ArrowDown') setActive(index => Math.min(results.length - 1, index + 1))
      else setActive(index => index < 0 ? results.length - 1 : Math.max(0, index - 1))
    } else if (event.key === 'Enter') {
      if (!open) return
      event.preventDefault()
      const result = selected ?? (typed && results.length ? results[0] : undefined)
      if (result) choose(result.code)
    } else if (event.key === 'Escape' && open) {
      event.preventDefault(); event.stopPropagation()
      setText(code ? shippingCountryName(code) : ''); setOpen(false); setActive(-1)
    }
  }

  return <div className="space-field shipping-field shipping-country" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) settle() }}>
    <label htmlFor={id}>Country</label>
    <input ref={hidden} type="hidden" name="country" value={code} readOnly />
    <div className="shipping-country-combo">
      <input id={id} role="combobox" type="text" autoComplete="shipping country-name" placeholder="Type a country" data-initial-focus
        aria-autocomplete="list" aria-controls={listId} aria-expanded={open && results.length > 0}
        aria-activedescendant={selected ? `${listId}-${selected.code}` : undefined}
        aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
        value={text} onFocus={event => event.currentTarget.select()} onClick={() => setOpen(true)}
        onChange={event => { setText(event.target.value); setOpen(true); setActive(-1) }} onKeyDown={handleKey} />
      <span className="shipping-country-caret" aria-hidden="true">▾</span>
    </div>
    {error && <small id={`${id}-error`} className="text-red">{error}</small>}
    {open && <div className="shipping-country-panel">
      <ul id={listId} role="listbox" aria-label="Countries and territories" hidden={!results.length}>
        {results.map((country, index) => <li key={country.code} id={`${listId}-${country.code}`}
          ref={index === active ? activeOption : undefined} role="option" aria-selected={index === active || (!typed && active < 0 && country.code === code)}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(country.code)}>
          <span>{country.name}</span><span className="shipping-country-code">{country.code}</span>
        </li>)}
      </ul>
      {!results.length && <p className="shipping-lookup-note" role="status">No matching countries. Try another name or code.</p>}
    </div>}
  </div>
}
