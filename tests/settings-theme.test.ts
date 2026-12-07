import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mockData, defaultPreferences } from '../src/mock/mockData.ts'
import { APPEARANCE_KEY, readTheme, saveTheme, visibleNotifications } from '../src/services/preferences.ts'
import { emptySocial, inboxFor, type SocialWorld } from '../src/services/socialState.ts'

test('appearance defaults to dark for missing, invalid or blocked browser storage; explicit choices round-trip', () => {
  assert.equal(readTheme(), 'dark')
  assert.equal(readTheme({ getItem: () => null }), 'dark')
  assert.equal(readTheme({ getItem: () => 'system' }), 'dark')
  assert.equal(readTheme({ getItem: () => { throw new Error('Blocked') } }), 'dark')
  const values = new Map<string, string>()
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
  saveTheme('light', storage); assert.equal(readTheme(storage), 'light')
  saveTheme('dark', storage); assert.equal(readTheme(storage), 'dark')
  assert.deepEqual([...values.keys()], [APPEARANCE_KEY])
  assert.doesNotThrow(() => saveTheme('light', { setItem: () => { throw new Error('Blocked') } }))
})
test('notification preferences hide categories without deleting activity; turning them back on restores stable rows', () => {
  const world: SocialWorld = { ...mockData, posts: [...mockData.posts, ...mockData.incomingPosts] }
  const viewer = mockData.people.find(person => person.uid === 'demo-lucia')!
  const rows = inboxFor(world, emptySocial(), viewer)
  const before = structuredClone(rows)
  const filtered = visibleNotifications(rows, { ...defaultPreferences, reactions: false })
  assert.ok(filtered.length < rows.length)
  assert.ok(filtered.every(row => row.kind !== 'reactions'))
  assert.deepEqual(rows, before)
  assert.deepEqual(visibleNotifications(rows, defaultPreferences), before)
  assert.equal(visibleNotifications(rows, { ...defaultPreferences, reactions: false, trophies: false, repliesAndMentions: false, thanksAndRewards: false }).length, 0)
  assert.deepEqual(defaultPreferences, mockData.defaultPreferences)
})
test('calendar preference does not alter notification delivery and starts off in every fresh demo', () => {
  const rows = mockData.inbox
  assert.equal(defaultPreferences.allEventsToGoogle, false)
  assert.deepEqual(visibleNotifications(rows, { ...defaultPreferences, allEventsToGoogle: true }), visibleNotifications(rows, defaultPreferences))
  const changed = { ...defaultPreferences, allEventsToGoogle: true }
  assert.equal(changed.allEventsToGoogle, true)
  assert.equal(structuredClone(mockData).defaultPreferences.allEventsToGoogle, false)
})
// These are the rendered theme roles, not a parallel test palette. Test readability where actual components use them.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const tokens = (source: string) => Object.fromEntries([...source.matchAll(/--color-([\w-]+):\s*(#[\da-fA-F]{6})/g)].map(match => [match[1], match[2]]))
const luminance = (hex: string) => {
  const channels = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}
test('both appearances give normal-sized text at least 4.5:1 contrast on their intended surfaces', () => {
  const base = tokens(css.split(':root {color-scheme')[0])
  const light = { ...base, ...tokens(css.split(":root[data-theme='light'] {")[1].split('}')[0]) }
  for (const [theme, palette] of Object.entries({ dark: base, light })) {
    for (const [foreground, background] of [['ink', 'page'], ['ink', 'card'], ['muted', 'card'], ['muted', 'gold-bg'], ['hint', 'page'], ['accent', 'card'], ['accent', 'gold-bg'], ['on-action', 'action'], ['on-purple', 'purple'], ['on-gold', 'gold'], ['green', 'card'], ['red', 'card']]) {
      const a = luminance(palette[foreground]), b = luminance(palette[background])
      assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5, `${theme}: ${foreground} on ${background}`)
    }
  }
})
