import type { ShippingDetails } from '../types.ts'
import { phonePrefix, regionOptions, requiresPostalCode, requiresTaxId, shippingCountryCode, shippingCountryName, taxIdLabel, requiresNeighborhood, showsNeighborhood, usesHouseNumber } from './shippingCountries.ts'
import { formatPostalCode, validPostalFormat } from './shippingLookup.ts'

export type ShippingErrors = Partial<Record<keyof ShippingDetails, string>>

export function shippingDraft(saved?: ShippingDetails): ShippingDetails {
  return {
    name:saved?.name ?? '', country:shippingCountryCode(saved?.country ?? ''), postalCode:saved?.postalCode ?? '',
    addressLines:saved?.addressLines ?? '', number:saved?.number ?? '', extras:saved?.extras ?? '',
    neighborhood:saved?.neighborhood ?? '', city:saved?.city ?? '', region:saved?.region ?? '',
    phone:saved?.phone ?? '', taxId:saved?.taxId ?? '',
  }
}

export function formatTaxId(country: string, value: string) {
  if (country === 'BR' && /^[\d.-]*$/.test(value)) {
    return value.replace(/[.-]/g,'').replace(/^(\d{3})(\d)/,'$1.$2')
      .replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/,'$1-$2')
  }
  if (country === 'CL' && /^[\dkK.-]*$/.test(value)) {
    const compact = value.replace(/[.-]/g,'').toUpperCase()
    if (/^\d{7,8}[\dK]$/.test(compact)) {
      const base = compact.slice(0,-1).replace(/\B(?=(\d{3})+(?!\d))/g,'.')
      return `${base}-${compact.at(-1)}`
    }
  }
  return value
}

function validCpf(value: string) {
  if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(value)) return false
  const digits = value.replace(/[.-]/g,'')
  if (/^(\d)\1{10}$/.test(digits)) return false
  const check = (index: number) => {
    const sum = [...digits.slice(0,index)].reduce((total,digit,offset) => total + Number(digit) * (index + 1 - offset),0)
    return sum * 10 % 11 % 10
  }
  return check(9) === Number(digits[9]) && check(10) === Number(digits[10])
}

function validRut(value: string) {
  if (!/^(?:\d{7,8}-?[\dK]|\d{1,2}\.\d{3}\.\d{3}-[\dK])$/i.test(value)) return false
  const digits = value.replace(/[.-]/g,'').toUpperCase()
  const sum = [...digits.slice(0,-1)].reverse().reduce((total,digit,index) => total + Number(digit) * (2 + index % 6),0)
  const check = 11 - sum % 11
  return digits.at(-1) === (check === 11 ? '0' : check === 10 ? 'K' : String(check))
}

export const requiresRegion = (country: string) => ['AR','AU','BR','CA','CN','IN','JP','MX','US'].includes(country)

export function validateShipping(details: ShippingDetails) {
  const country = shippingCountryCode(details.country ?? '')
  const clean = shippingDraft(details)
  for (const key of Object.keys(clean) as (keyof ShippingDetails)[]) clean[key] = clean[key].trim()
  clean.country = country
  const errors: ShippingErrors = {}
  if (!country) errors.country = 'Choose a country.'
  if (!clean.name) errors.name = 'Enter the recipient’s name.'
  if (requiresPostalCode(country) && !clean.postalCode) errors.postalCode = 'Enter the postal code.'
  else if (requiresPostalCode(country) && !validPostalFormat(country, clean.postalCode)) errors.postalCode = country === 'BR' ? 'Enter an 8-digit CEP.' : 'Enter a valid postal code for this country.'
  // Where the number isn't its own field, anything left in it from another country joins Address line 1.
  if (country && !usesHouseNumber(country)) {
    if (clean.number && clean.number !== 'S/N') clean.addressLines = `${clean.number} ${clean.addressLines}`.trim()
    clean.number = ''
  }
  if (country && !showsNeighborhood(country)) clean.neighborhood = ''
  const regions = regionOptions(country)
  if (requiresRegion(country) && !clean.region) errors.region = regions ? 'Pick the state.' : 'Enter the state, province or region.'
  else if (regions && clean.region && !regions.some(([code]) => code === clean.region)) errors.region = 'Pick the state from the list.'
  if (!clean.addressLines) errors.addressLines = usesHouseNumber(country) || !country ? 'Enter the street.' : 'Enter the street address.'
  if (usesHouseNumber(country) && !clean.number) errors.number = 'Enter a number or choose No number.'
  if (!clean.city) errors.city = 'Enter a city or municipality.'
  if (requiresNeighborhood(country) && !clean.neighborhood) errors.neighborhood = country === 'MX' ? 'Enter the colonia.' : 'Enter the bairro.'
  const phoneDigits = clean.phone.replace(/\D/g,'')
  if (!/^\+?[\d ().-]+$/.test(clean.phone) || phoneDigits.length < 7 || phoneDigits.length > 15 || phoneDigits === phonePrefix(country).slice(1)) errors.phone = 'Enter the courier phone number.'
  if (!clean.taxId && requiresTaxId(country)) errors.taxId = `Enter the recipient’s ${taxIdLabel(country)}.`
  else if (country === 'BR' && !validCpf(clean.taxId)) errors.taxId = 'Enter a valid CPF with 11 digits.'
  else if (country === 'AR' && !/^\d{7,8}$/.test(clean.taxId)) errors.taxId = 'Enter a DNI with 7 or 8 digits.'
  else if (country === 'CL' && !validRut(clean.taxId)) errors.taxId = 'Enter a valid RUT, including its check digit.'
  for (const key of Object.keys(clean) as (keyof ShippingDetails)[]) {
    if (clean[key].length > 200) errors[key] = 'Use up to 200 characters.'
  }
  clean.postalCode = requiresPostalCode(country) ? formatPostalCode(country, clean.postalCode) : ''
  clean.taxId = formatTaxId(country, clean.taxId)
  return { details: clean, errors }
}

export function shippingLines(details: ShippingDetails) {
  return [
    details.name,
    [details.addressLines,details.number].filter(Boolean).join(', '),
    details.extras,
    details.neighborhood,
    [details.city,details.region].filter(Boolean).join(', '),
    details.postalCode,
    shippingCountryName(details.country),
  ].filter(Boolean)
}

export function splitStreetNumber(country: string, value: string) {
  const address = value.trim()
  const suffix = /^(.+?),\s*(\d+[a-z]?(?:[-/]\d+[a-z]?)?)$/i.exec(address)
  if (suffix) return { addressLines:suffix[1].trim(), number:suffix[2] }
  // Leading numbers can also be part of a street name, particularly outside
  // locales where the house number normally comes first.
  if (!['AU','CA','GB','IE','NZ','US'].includes(country)) return null
  const prefix = /^(\d+[a-z]?(?:[-/]\d+[a-z]?)?)\s+(\p{L}.+)$/iu.exec(address)
  return prefix ? { addressLines:prefix[2].trim(), number:prefix[1] } : null
}
