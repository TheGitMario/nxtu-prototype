import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData, spaceMaker } from '../src/mock/mockData.ts'
import { administer, answerTrivia, bannersFor, createPost, emptySocial, inboxFor, takeChallenge, type SocialWorld } from '../src/services/socialState.ts'

// December round, Feed (Mario, Dec 13). Fictional data only.
const world: SocialWorld = { ...mockData, people: [...mockData.people, spaceMaker], posts: [...mockData.posts, ...mockData.incomingPosts] }
const admin = mockData.people.find(p => p.uid === 'demo-ana')!

test('a plain post can be tagged as a question', () => {
  const r = createPost(world, emptySocial(), { requestId: 'q1', viewer: mockData.people.find(p => p.uid === 'demo-lucia')!, groupId: null, body: 'Who knows Detox?', photos: 0, addOn: { kind: 'none' }, lock: null, putInBanner: false, scheduledFor: null, question: true })
  assert.ok(r.ok); if (!r.ok) return
  assert.equal(r.state.posts.at(-1)?.question, true)
})

test('a right trivia answer pays its item once; a wrong one pays nothing', () => {
  const r = createPost(world, emptySocial(), { requestId: 't1', viewer: admin, groupId: null, body: 'First Outpost?', photos: 0, addOn: { kind: 'poll', options: ['Lisbon', 'Medellín'], endsAt: '2027-01-01T00:00:00Z', promptType: 'trivia', correctIndex: 1, reward: { itemTypeId: 'candy_cane', amount: 1 } }, lock: null, putInBanner: false, scheduledFor: null })
  if (!r.ok) { assert.fail(r.error.message); return }
  const id = r.state.posts.at(-1)!.id
  assert.equal(answerTrivia(world, r.state, { uid: 'demo-lucia', postId: id, option: 0 }).paid, null)
  const right = answerTrivia(world, r.state, { uid: 'demo-lucia', postId: id, option: 1 })
  assert.deepEqual(right.paid, { itemTypeId: 'candy_cane', amount: 1 })
  assert.equal(answerTrivia(world, right.state, { uid: 'demo-lucia', postId: id, option: 1 }).paid, null)
})

test('max per person caps the total for a repeating reward', () => {
  const r = createPost(world, emptySocial(), { requestId: 'c1', viewer: admin, groupId: null, body: 'Desk photo', photos: 0, addOn: { kind: 'challenge', template: 'A line', photoRequired: false, minWords: 0, maxWords: null, replies: 'public', endsAt: null, reward: { itemTypeId: 'xcoin', amountEach: 20, maxPeople: null, frequency: 'always', maxAmount: 30 } }, lock: null, putInBanner: false, scheduledFor: null })
  if (!r.ok) { assert.fail(r.error.message); return }
  const id = r.state.posts.at(-1)!.id
  const a = takeChallenge(world, r.state, { requestId: 'e1', postId: id, uid: 'demo-lucia', text: 'one', photo: false })
  if (!a.ok) { assert.fail(a.error.message); return }
  const b = takeChallenge(world, a.state, { requestId: 'e2', postId: id, uid: 'demo-lucia', text: 'two', photo: false })
  if (!b.ok) { assert.fail(b.error.message); return }
  assert.equal(a.data.reward?.amount, 20)
  assert.equal(b.data.reward?.amount, 10)
})

test('a trivia reward stops after its people limit', () => {
  const r = createPost(world, emptySocial(), { requestId: 't2', viewer: admin, groupId: null, body: 'Which planet?', photos: 0, addOn: { kind: 'poll', options: ['Saturn', 'Jupiter'], endsAt: '2027-01-01T00:00:00Z', promptType: 'trivia', correctIndex: 0, reward: { itemTypeId: 'candy_cane', amount: 2, maxPeople: 1 } }, lock: null, putInBanner: false, scheduledFor: null })
  if (!r.ok) { assert.fail(r.error.message); return }
  const id = r.state.posts.at(-1)!.id
  const first = answerTrivia(world, r.state, { uid: 'demo-lucia', postId: id, option: 0 })
  assert.deepEqual(first.paid, { itemTypeId: 'candy_cane', amount: 2 })
  const second = answerTrivia(world, first.state, { uid: 'demo-teo', postId: id, option: 0 })
  assert.equal(second.paid, null)
  assert.equal(second.capped, true)
})

test('a community goal cannot be bigger than the people limit', () => {
  const r = createPost(world, emptySocial(), { requestId: 'g1', viewer: admin, groupId: null, body: 'Door 9', photos: 0, addOn: { kind: 'challenge', template: 'A line', photoRequired: false, minWords: 0, maxWords: null, replies: 'public', endsAt: null, reward: { itemTypeId: 'xcoin', amountEach: 20, maxPeople: 10, frequency: 'once', maxAmount: null }, milestone: { target: 25, action: 'reward', itemTypeId: 'xcoin' } }, lock: null, putInBanner: false, scheduledFor: null })
  assert.equal(r.ok, false)
})

test('people paid when a goal is reached get an Inbox line that says so', () => {
  const r = createPost(world, emptySocial(), { requestId: 'g2', viewer: admin, groupId: null, body: 'Road to X-MAS, Door 9', photos: 0, addOn: { kind: 'challenge', template: 'A line', photoRequired: false, minWords: 0, maxWords: null, replies: 'public', endsAt: null, reward: { itemTypeId: 'xcoin', amountEach: 20, maxPeople: 10, frequency: 'once', maxAmount: null }, milestone: { target: 2, action: 'reward', itemTypeId: 'xcoin' } }, lock: null, putInBanner: false, scheduledFor: null })
  if (!r.ok) { assert.fail(r.error.message); return }
  const id = r.state.posts.at(-1)!.id
  const a = takeChallenge(world, r.state, { requestId: 'g2a', postId: id, uid: 'demo-lucia', text: 'one', photo: false })
  if (!a.ok) { assert.fail(a.error.message); return }
  assert.equal(a.data.reward?.amount ?? 0, 0)
  const b = takeChallenge(world, a.state, { requestId: 'g2b', postId: id, uid: 'demo-teo', text: 'two', photo: false })
  if (!b.ok) { assert.fail(b.error.message); return }
  const lucia = world.people!.find(p => p.uid === 'demo-lucia')!
  const line = inboxFor(world, b.state, lucia).find(row => row.kind === 'reward' && row.postId === id)
  assert.ok(line && line.text.startsWith('The community goal was reached'), line?.text)
})

test('an admin can unlock a locked post', () => {
  const locked = world.posts.find(p => p.lock)!
  const r = administer(world, emptySocial(), admin, { kind: 'lock_post', postId: locked.id, lock: null }, 'u1')
  if (!r.ok) { assert.fail(r.error.message); return }
  assert.equal(r.state.posts.find(p => p.id === locked.id)?.lock ?? r.state.postEdits?.[locked.id]?.lock ?? null, null)
})

test('a post put in the banner from its menu pushes the last banner out instead of failing', () => {
  const locked = world.posts.find(p => p.lock && !p.groupId)!
  const before = bannersFor(world.banners ?? [], emptySocial(), world)
  const banner = { ...before[0], id: 'banner-post-test', title: 'Door 5', line: 'Hold enough to open it.', buttonText: 'See the post', target: { kind: 'post' as const, value: locked.id }, startsAt: null, endsAt: null }
  const r = administer(world, emptySocial(), admin, { kind: 'save_banner', banner, create: true, stepDown: true }, 'b1')
  if (!r.ok) { assert.fail(r.error.message); return }
  const after = bannersFor(world.banners ?? [], r.state, world)
  assert.equal(after[0].id, 'banner-post-test')
  assert.equal(after.length, Math.min(3, before.length + 1))
})

test('an admin can lock a challenge; people who hold too little cannot take it yet', () => {
  const r = createPost(world, emptySocial(), { requestId: 'lc1', viewer: admin, groupId: null, body: 'Secret door', photos: 0, addOn: { kind: 'challenge', template: 'A line', photoRequired: false, minWords: 0, maxWords: null, replies: 'public', endsAt: null }, lock: { itemTypeId: 'candy_cane', amount: 999 }, putInBanner: false, scheduledFor: null })
  if (!r.ok) { assert.fail(r.error.message); return }
  const id = r.state.posts.at(-1)!.id
  assert.equal(takeChallenge(world, r.state, { requestId: 'lc1a', postId: id, uid: 'demo-teo', text: 'hi', photo: false }).ok, false)
})
