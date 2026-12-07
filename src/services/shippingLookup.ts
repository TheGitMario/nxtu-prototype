import { requiresPostalCode } from './shippingCountries.ts'
import type { ShippingDetails } from '../types.ts'

export const postalFields = ['addressLines', 'neighborhood', 'city', 'region'] as const
export type PostalField = typeof postalFields[number]
export type PostalMatch = Partial<Pick<ShippingDetails, PostalField>>
export type EditedAddress = Partial<Record<PostalField, boolean>>

const formats: Record<string, RegExp> = {
  BR:/^\d{5}-?\d{3}$/, PT:/^\d{4}-?\d{3}$/, MX:/^\d{5}$/, US:/^\d{5}(?:-\d{4})?$/,
  AU:/^\d{4}$/, ES:/^\d{5}$/, DE:/^\d{5}$/, IT:/^\d{5}$/, PL:/^\d{2}-?\d{3}$/, FR:/^\d{5}$/,
}
const validationFormats: Record<string, RegExp> = {
  ...formats,
  CA:/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ] ?\d[ABCEGHJ-NPRSTVWXYZ]\d$/i,
  GB:/^(?:GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i,
}

// Sample localities for the prototype. This deliberately small fixture contains
// public locality/street labels only, with no recipients or personal details.
const fixture: Record<string, readonly PostalMatch[]> = {
  'BR:01310100': [{ addressLines:'Avenida Paulista', neighborhood:'Bela Vista', city:'São Paulo', region:'SP' }],
  'BR:01001000': [{ addressLines:'Praça da Sé', neighborhood:'Sé', city:'São Paulo', region:'SP' }],
  'BR:20040020': [{ addressLines:'Rua da Assembleia', neighborhood:'Centro', city:'Rio de Janeiro', region:'RJ' }],
  'PT:1000001': [{ addressLines:'Rua de Dona Estefânia', city:'Lisboa' }],
  'PT:1100148': [{ addressLines:'Rua dos Douradores', city:'Lisboa' }, { addressLines:'Rua da Madalena', city:'Lisboa' }],
  'PT:4000001': [{ addressLines:'Rua de Santa Catarina', city:'Porto' }],
  'MX:06000': [
    { neighborhood:'Centro (Área 1)', city:'Cuauhtémoc', region:'Ciudad de México' },
    { neighborhood:'Centro (Área 2)', city:'Cuauhtémoc', region:'Ciudad de México' },
  ],
  'MX:03100': [
    { neighborhood:'Del Valle Centro', city:'Benito Juárez', region:'Ciudad de México' },
    { neighborhood:'Insurgentes San Borja', city:'Benito Juárez', region:'Ciudad de México' },
  ],
  'MX:44100': [{ neighborhood:'Guadalajara Centro', city:'Guadalajara', region:'Jalisco' }],
  'MX:77780': [{ region:'Quintana Roo' }],
  'US:10001': [{ city:'New York', region:'NY' }],
  'US:94103': [{ city:'San Francisco', region:'CA' }],
  'US:90210': [{ city:'Beverly Hills', region:'CA' }],
  'AU:2000': [{ city:'Sydney', region:'NSW' }],
  'AU:3000': [{ city:'Melbourne', region:'VIC' }],
  'ES:28001': [{ city:'Madrid' }],
  'ES:08001': [{ city:'Barcelona' }],
  'DE:10115': [{ city:'Berlin' }],
  'DE:80331': [{ city:'München' }],
  'IT:00184': [{ city:'Roma' }],
  'IT:20121': [{ city:'Milano' }],
  'PL:00001': [{ city:'Warszawa' }],
  'PL:31001': [{ city:'Kraków' }],
  'FR:75001': [{ city:'Paris' }],
  'FR:69001': [{ city:'Lyon' }],
}

export const brazilianSampleCeps = Object.entries(fixture)
  .filter(([key]) => key.startsWith('BR:'))
  .map(([key, matches]) => ({ code:formatPostalCode('BR',key.slice(3)), city:matches[0].city }))

export function formatPostalCode(country: string, value: string) {
  const formatPoint = country === 'BR' ? 5 : country === 'PT' ? 4 : 0
  if (!formatPoint || !/^[\d-]*$/.test(value)) return value
  const digits = value.replace(/-/g,'')
  return digits.length > formatPoint ? `${digits.slice(0,formatPoint)}-${digits.slice(formatPoint)}` : digits
}

export function validPostalFormat(country: string, value: string) {
  return (validationFormats[country] ?? /^[\p{L}\d][\p{L}\d -]{0,14}$/u).test(value.trim())
}

export function postalLookupKey(country: string, value: string) {
  const code = value.trim()
  if (!requiresPostalCode(country) || !Object.hasOwn(formats, country) || !formats[country].test(code)) return null
  return `${country}:${country === 'US' ? code.slice(0,5) : code.replace(/-/g,'')}`
}

export function lookupPostalCode(country: string, postalCode: string): readonly PostalMatch[] {
  const key = postalLookupKey(country, postalCode)
  return key ? fixture[key] ?? [] : []
}

export function applyPostalMatch(details: ShippingDetails, edited: EditedAddress, match: PostalMatch): ShippingDetails {
  const next = { ...details }
  for (const field of postalFields) {
    if (!edited[field]) next[field] = match[field] ?? ''
  }
  return next
}
