import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mockData } from '../src/mock/mockData.ts'
import { canOpenLockedPost, loadDemoData, normalizeCandyCanes } from '../src/services/dataService.ts'
test('offline fallback is immediate, fictional and isolated between loads', async () => {
  const offline = () => Promise.reject(new Error('No Java'))
  const first = await loadDemoData(offline)
  assert.equal(first.source, 'memory')
  first.data.startingBalances['demo-lucia'].xcoin = 0
  assert.equal((await loadDemoData(offline)).data.startingBalances['demo-lucia'].xcoin, 1550)
  assert.equal(mockData.people.length, 28)
  const portraits = mockData.people.map(person => {
    assert.ok(person.uid.startsWith('demo-'))
    assert.match(person.avatarAssetId ?? '', /^(?:persona-[a-z-]+|\/art\/avatars\/[a-z-]+\.webp)$/)
    return readFileSync(new URL('../public' + (person.avatarAssetId?.startsWith('persona-') ? '/full-release/web/' + person.avatarAssetId + '@1x.webp' : person.avatarAssetId), import.meta.url)).toString('base64')
  })
  assert.equal(new Set(portraits).size, mockData.people.length)
  assert.equal(mockData.trophies.length, 24)
  assert.equal(mockData.newcomer.steps.length, 5)
})
test('emulator adapter result uses the same data contract', async () => {
  const oldFixture = { ...mockData, people: mockData.people.map(person => ({ ...person, avatarAssetId: null })) }
  const result = await loadDemoData(async () => oldFixture)
  assert.equal(result.source, 'emulators')
  assert.deepEqual(result.data.people, mockData.people)
})
test('candy testing clamps input and holding unlocks without spending', () => {
  assert.equal(normalizeCandyCanes(-3), 0)
  assert.equal(normalizeCandyCanes(NaN), 0)
  assert.equal(normalizeCandyCanes(2.9), 2)
  assert.equal(normalizeCandyCanes(1000), 999)
  assert.equal(canOpenLockedPost(2, 3), false)
  assert.equal(canOpenLockedPost(3, 3), true)
  assert.equal(mockData.startingBalances['demo-lucia'].candy_cane, 2)
})
