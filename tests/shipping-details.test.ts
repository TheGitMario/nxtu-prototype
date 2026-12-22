import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mockData } from '../src/mock/mockData.ts'
import { applyPostalMatch, brazilianSampleCeps, formatPostalCode, lookupPostalCode, postalLookupKey } from '../src/services/shippingLookup.ts'
import { formatTaxId, shippingDraft, shippingLines, splitStreetNumber, validateShipping } from '../src/services/shippingDetails.ts'
import { findShippingCountries, phonePrefix, requiresPostalCode, taxIdLabel } from '../src/services/shippingCountries.ts'
import { emptySocial, santaShippingFor, saveSantaShipping, saveShipping, shippingFor } from '../src/services/socialState.ts'

const world = mockData
const lucia = world.people.find(person => person.uid === 'demo-lucia')!
const priya = world.people.find(person => person.uid === 'demo-priya')!
const ana = world.people.find(person => person.uid === 'demo-ana')!
const nadia = world.people.find(person => person.uid === 'demo-nadia')!
const address = {
  ...shippingDraft(), name:'Demo Recipient', country:'BR', postalCode:'01310100', city:'São Paulo', region:'SP',
  addressLines:'Demo street', number:'10', neighborhood:'Bela Vista', phone:'+55 11 0000 0000',
}
const valid = (country: string, taxId: string) =>
  !validateShipping({ ...address, country, taxId }).errors.taxId

test('CEP lookup formats eight digits and fills street, neighborhood, municipality and state', () => {
  assert.equal(formatPostalCode('BR','01310100'),'01310-100')
  assert.equal(postalLookupKey('BR','01310-10'),null)
  assert.deepEqual(lookupPostalCode('BR','01310-100'),[
    { addressLines:'Avenida Paulista', neighborhood:'Bela Vista', city:'São Paulo', region:'SP' },
  ])
  assert.deepEqual(lookupPostalCode('BR','99999-999'),[])
  assert.equal(brazilianSampleCeps.length,3)
  for (const { code,city } of brazilianSampleCeps) {
    assert.equal(lookupPostalCode('BR',code)[0]?.city,city)
  }
  assert.ok(saveShipping(world,emptySocial(),lucia,{ ...address,postalCode:'99999-999',taxId:'52998224725' }).ok)
})

test('Mexico lists colonias and keeps municipality separate from state', () => {
  const options = lookupPostalCode('MX','06000')
  assert.equal(options.length,2)
  const details = applyPostalMatch(shippingDraft(),{},options[1])
  assert.equal(details.neighborhood,'Centro (Área 2)')
  assert.equal(details.city,'Cuauhtémoc')
  assert.equal(details.region,'Ciudad de México')
  const stateOnly = applyPostalMatch(shippingDraft(),{},lookupPostalCode('MX','77780')[0])
  assert.equal(stateOnly.city,'')
  assert.equal(stateOnly.region,'Quintana Roo')
  assert.equal(lookupPostalCode('PT','1100-148').length,2)
})

test('a re-lookup changes previous suggestions and preserves manual edits, including cleared fields', () => {
  const initial = applyPostalMatch(shippingDraft(),{},lookupPostalCode('BR','01310-100')[0])
  const refined = { ...initial, addressLines:'My street', neighborhood:'' }
  const next = applyPostalMatch(refined,{ addressLines:true, neighborhood:true },lookupPostalCode('BR','20040-020')[0])
  assert.equal(next.addressLines,'My street')
  assert.equal(next.neighborhood,'')
  assert.equal(next.city,'Rio de Janeiro')
  assert.equal(next.region,'RJ')
})

test('other supported lookups fill the appropriate locality, and unsupported locales stay manual', () => {
  for (const [country,code,city,region] of [
    ['US','10001','New York','NY'], ['AU','2000','Sydney','NSW'], ['ES','28001','Madrid'],
    ['DE','10115','Berlin'], ['IT','00184','Roma'], ['PL','00-001','Warszawa'], ['FR','75001','Paris'],
  ]) {
    const match = lookupPostalCode(country!,code!)[0]
    assert.equal(match.city,city)
    assert.equal(match.region,region)
    assert.equal(match.addressLines,undefined)
  }
  assert.equal(postalLookupKey('GB','12345'),null)
  assert.equal(phonePrefix('HK'),'+852')
  for (const country of ['HK','AE','PA','BS','QA']) {
    assert.equal(requiresPostalCode(country),false)
    assert.equal(postalLookupKey(country,'12345'),null)
  }
  const saved = saveShipping(world,emptySocial(),lucia,{ ...address,country:'HK', postalCode:'', number:'S/N' })
  assert.ok(saved.ok)
  const details = shippingFor(saved.state,lucia,lucia.uid)!
  assert.equal(details.postalCode,'')
  assert.equal(details.taxId,'')
  // Hong Kong has no separate house-number field, so a leftover S/N is dropped and Address line 1 stays as typed.
  assert.match(shippingLines(details).join('\n'),/^Demo street$/m)
  assert.equal(details.number,'')
})

test('Vault save validates CPF check digits and formats a valid CPF', () => {
  assert.equal(formatTaxId('BR','52998224725'),'529.982.247-25')
  const saved = saveShipping(world,emptySocial(),lucia,{ ...address, taxId:'52998224725' })
  assert.ok(saved.ok)
  assert.equal(saved.state.shipping[lucia.uid].taxId,'529.982.247-25')
  assert.equal(saved.state.shipping[lucia.uid].postalCode,'01310-100')
  for (const taxId of ['52998224726','11111111111','5299822472','']) {
    assert.equal(saveShipping(world,emptySocial(),lucia,{ ...address, taxId }).ok,false)
  }
})

test('DNI accepts only 7 or 8 digits and optional Tax IDs do not enforce local formats', () => {
  assert.equal(valid('AR','1234567'),true)
  assert.equal(valid('AR','12345678'),true)
  for (const value of ['', '123456', '123456789', '1234567X']) assert.equal(valid('AR',value),false)
  for (const code of ['MX','CO','PE','UY','EC','CR','ES','PT','KR','IN','US']) {
    assert.equal(valid(code,''),true)
    assert.equal(valid(code,'DEMO-ID'),true)
  }
  assert.equal(taxIdLabel('KR'),'PCCC customs code')
})

test('RUT verifies numeric, K, and zero check digits with Modulo 11', () => {
  assert.equal(formatTaxId('CL','12345670k'),'12.345.670-K')
  for (const value of ['12.345.678-5','12.345.670-K','12.345.675-0']) assert.equal(valid('CL',value),true)
  for (const value of ['12.345.678-4','12.345.670-0','12.345.675-K','12..345.678-5']) assert.equal(valid('CL',value),false)
})

test('autofilled street and number split only when the street contains an unambiguous address pattern', () => {
  assert.deepEqual(splitStreetNumber('US','123 Main St'),{ addressLines:'Main St',number:'123' })
  assert.deepEqual(splitStreetNumber('BR','Rua Augusta, 450'),{ addressLines:'Rua Augusta',number:'450' })
  assert.equal(splitStreetNumber('BR','15 de Novembro'),null)
  assert.equal(splitStreetNumber('US','Main St'),null)
})

test('Secret Santa shipping is separate from Vault and limited to the recipient, assignee and organizer', () => {
  const vault = saveShipping(world,emptySocial(),lucia,{ ...address,taxId:'52998224725' })
  assert.ok(vault.ok)
  assert.equal(santaShippingFor(world,vault.state,priya),null)
  assert.equal(saveSantaShipping(world,vault.state,priya,address).ok,false)
  assert.equal(saveSantaShipping(world,vault.state,lucia,{ ...address,taxId:'52998224726' }).ok,false)
  const santa = saveSantaShipping(world,vault.state,lucia,{ ...address,number:'99',taxId:'52998224725' })
  assert.ok(santa.ok)
  assert.equal(shippingFor(santa.state,lucia,lucia.uid)?.number,'10')
  assert.equal(shippingFor(santa.state,priya,lucia.uid),null)
  assert.equal(santaShippingFor(world,santa.state,priya)?.number,'99')
  assert.equal(santaShippingFor(world,santa.state,ana)?.taxId,'529.982.247-25')
  assert.equal(santaShippingFor(world,santa.state,{ ...nadia,roles:['admin'] }),null)
})

test('country search finds exact ISO codes, aliases and accent-insensitive names', () => {
  assert.equal(findShippingCountries('BR')[0]?.code,'BR')
  assert.deepEqual(findShippingCountries('Brasil').map(country => country.code),['BR'])
  assert.deepEqual(findShippingCountries('UAE').map(country => country.code),['AE'])
  assert.equal(findShippingCountries('U.S.A.')[0]?.code,'US')
  assert.equal(findShippingCountries('UK')[0]?.code,'GB')
  assert.equal(findShippingCountries('cote d ivoire')[0]?.code,'CI')
  assert.deepEqual(findShippingCountries('not a country'),[])
})

test('Brazil and Mexico need a neighbourhood; only countries with a known ID show the tax field', async () => {
  const { hasTaxId, neighborhoodLabel } = await import('../src/services/shippingCountries.ts')
  assert.match(validateShipping({ ...address, neighborhood: '', taxId: '52998224725' }).errors.neighborhood ?? '', /bairro/)
  assert.equal(validateShipping({ ...address, taxId: '52998224725' }).errors.neighborhood, undefined)
  assert.equal(neighborhoodLabel('MX'), 'Colonia')
  assert.equal(hasTaxId('US'), false)
  assert.equal(taxIdLabel('US'), 'Tax ID')
})
