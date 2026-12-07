import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { findShippingCountries, shippingCountries } from '../services/shippingCountries'
import { SearchIcon } from './icons'

export default function ShippingCountryField({ id, initialCountry, error }: {
  id: string; initialCountry: string; error?: string
}) {
  const listId = useId()
  const select = useRef<HTMLSelectElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const activeOption = useRef<HTMLLIElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const results = open ? findShippingCountries(query) : []
  const selected = results[active]

  useLayoutEffect(() => {
    if (open) search.current?.focus({ preventScroll: true })
  }, [open])
  useLayoutEffect(() => {
    const option = activeOption.current
    const list = option?.parentElement
    if (!option || !list) return
    const row = option.getBoundingClientRect()
    const viewport = list.getBoundingClientRect()
    if (row.top < viewport.top) list.scrollTop += row.top - viewport.top
    else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom
  }, [active])

  const close = () => { setOpen(false); setQuery(''); setActive(-1) }
  const choose = (code: string) => {
    const field = select.current
    if (!field) return
    field.value = code
    field.dispatchEvent(new Event('input',{bubbles:true}))
    field.dispatchEvent(new Event('change',{bubbles:true}))
    close()
    field.focus({ preventScroll:true })
  }

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        if (!results.length) return
        if (event.key === 'ArrowDown') setActive(index => Math.min(results.length-1,index+1))
        else setActive(index => index < 0 ? results.length-1 : Math.max(0,index-1))
        break
      }
      case 'Enter': {
        event.preventDefault()
        const result = selected ?? (results.length === 1 ? results[0] : undefined)
        if (result) choose(result.code)
        break
      }
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        close()
        trigger.current?.focus({ preventScroll:true })
        break
    }
  }

  return <div className="space-field shipping-field shipping-country" onBlur={event => {
    if (open && !event.currentTarget.contains(event.relatedTarget)) close()
  }}>
    <label htmlFor={id}>Country</label>
    <div className="shipping-country-controls">
      <select ref={select} id={id} name="country" autoComplete="shipping country" required
        defaultValue={initialCountry} data-initial-focus
        aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}>
        <option value="">Select a country</option>
        {shippingCountries.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}
      </select>
      <button ref={trigger} type="button" className="shipping-country-search tactile-white"
        aria-label="Search countries" aria-expanded={open} aria-controls={open ? `${listId}-panel` : undefined}
        onClick={() => open ? close() : setOpen(true)}>
        <SearchIcon size={15} /> Search
      </button>
    </div>
    {error && <small id={`${id}-error`} className="text-red">{error}</small>}
    {open && <div className="shipping-country-panel" id={`${listId}-panel`}>
      <label htmlFor={`${listId}-input`} className="sr-only">Search by country name or code</label>
      <input id={`${listId}-input`} ref={search} role="combobox" type="search" autoComplete="off"
        placeholder="Search by country name or code" aria-autocomplete="list" aria-controls={listId}
        aria-expanded={results.length > 0} aria-activedescendant={selected ? `${listId}-${selected.code}` : undefined}
        value={query} onChange={event => { setQuery(event.target.value); setActive(-1) }} onKeyDown={handleKey} />
      <ul id={listId} role="listbox" aria-label="Countries and territories" hidden={!results.length}>
        {results.map((country,index) => <li key={country.code} id={`${listId}-${country.code}`}
          ref={index === active ? activeOption : undefined} role="option" aria-selected={index === active}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(country.code)}>
          <span>{country.name}</span><span className="shipping-country-code">{country.code}</span>
        </li>)}
      </ul>
      {!results.length && <p className="shipping-lookup-note" role="status">No matching countries. Try another name or code.</p>}
    </div>}
  </div>
}
