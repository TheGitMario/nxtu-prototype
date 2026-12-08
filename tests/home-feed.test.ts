import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { applyFilter, extraReactionKeys, heldAmount, incomingPostAction, lockState, pollPercentages, reactionCount, splitCaughtUp, splitMentions, thanksSummary, toggleKey, visiblePosts } from '../src/services/feedLogic.ts'

const { posts, groups, startingBalances } = mockData
const postById = (id: string) => posts.find(post => post.id === id)!

test('feed is newest first, always, and every filter keeps that order', () => {
  const feed = visiblePosts(posts, groups, 'demo-lucia')
  const times = feed.map(post => Date.parse(post.publishedAt))
  assert.deepEqual(times, [...times].sort((a, b) => b - a))
  for (const filter of ['All', 'Challenges', 'Polls', 'Thanks', 'Groups'] as const) {
    const filtered = applyFilter(feed, filter).map(post => Date.parse(post.publishedAt))
    assert.deepEqual(filtered, [...filtered].sort((a, b) => b - a))
  }
})

test('new-post pill requires unseen posts above the viewport and dismisses near the top', () => {
  assert.equal(incomingPostAction(0, 800, true), 'none')
  assert.equal(incomingPostAction(1, 0, false), 'reveal')
  assert.equal(incomingPostAction(1, 120, false), 'reveal')
  assert.equal(incomingPostAction(1, 121, true), 'none')
  assert.equal(incomingPostAction(1, 240, true), 'none')
  assert.equal(incomingPostAction(1, 300, false), 'none')
  assert.equal(incomingPostAction(1, 300, true), 'show-pill')
})

test('type filters show only their type, Groups shows only group posts', () => {
  const feed = visiblePosts(posts, groups, 'demo-lucia')
  assert.ok(applyFilter(feed, 'Challenges').every(post => post.type === 'challenge'))
  assert.ok(applyFilter(feed, 'Polls').every(post => post.type === 'poll'))
  assert.ok(applyFilter(feed, 'Thanks').every(post => post.type === 'thanks'))
  assert.ok(applyFilter(feed, 'Groups').length > 0 && applyFilter(feed, 'Groups').every(post => post.groupId !== null))
  assert.equal(applyFilter(feed, 'All').length, feed.length)
})

test('group posts only reach members, and invite-only content stays hidden from non-members', () => {
  const lucia = visiblePosts(posts, groups, 'demo-lucia').map(post => post.id)
  assert.ok(!lucia.includes('p08'), 'Lucia starts in Claude Certified and Lisbon, not X-Chuteiras')
  assert.ok(visiblePosts(posts, groups, 'demo-rafa').some(post => post.id === 'p08'), 'X-Chuteiras members still see its posts')
  assert.ok(!lucia.includes('p09'), 'Lucia is not in the invite-only book club')
  assert.ok(visiblePosts(posts, groups, 'demo-kwame').some(post => post.id === 'p09'))
  assert.ok(!visiblePosts(posts, groups, 'demo-eugenia').some(post => post.id === 'p08'))
})

test('hidden posts leave only the hider’s feed', () => {
  assert.ok(!visiblePosts(posts, groups, 'demo-lucia', ['p03']).some(post => post.id === 'p03'))
  assert.ok(visiblePosts(posts, groups, 'demo-nadia').some(post => post.id === 'p03'))
})

test('the caught up line falls after the last 3 days', () => {
  const { fresh, older } = splitCaughtUp(visiblePosts(posts, groups, 'demo-lucia'))
  assert.ok(fresh.length > 0 && older.length > 0)
  assert.ok(older.every(post => !fresh.includes(post)))
  assert.ok(older.some(post => post.id === 'p12'))
})

test('locked post opens when the held candy canes meet the threshold, and nothing is deducted', () => {
  const lock = postById('p05').lock!
  const lucia = startingBalances['demo-lucia']
  assert.deepEqual(lockState(lock, lucia, 2), { open: false, held: 2, needed: 3 })
  assert.equal(lockState(lock, lucia, 3).open, true)
  assert.equal(lockState(lock, lucia, 99).open, true)
  assert.equal(lockState(lock, lucia, 3).held, 3, 'held is reported as is, never reduced')
  assert.equal(lucia.candy_cane, 2, 'starting balance untouched')
  assert.equal(lucia.xcoin, 1550)
  assert.equal(heldAmount(lucia, 7, 'xcoin'), 1550, 'the tester only changes candy canes')
})

test('reactions: fixed ones always count, yours swap in for the seed, other emoji show once used', () => {
  const post = postById('p01')
  assert.equal(reactionCount(post, 'high_five', ['high_five'], ['high_five']), 14)
  assert.equal(reactionCount(post, 'high_five', ['high_five'], []), 13)
  assert.equal(reactionCount(post, 'check', [], ['check']), 3)
  assert.equal(reactionCount(postById('p09'), 'high_five', [], []), 0)
  assert.deepEqual(extraReactionKeys(post, [], []), ['🔥'])
  assert.deepEqual(extraReactionKeys(postById('p09'), [], ['🎉']), ['🎉'])
  assert.deepEqual(toggleKey(['heart'], 'heart'), [])
  assert.deepEqual(toggleKey(['heart'], 'check'), ['heart', 'check'])
})

test('poll results are percentages and follow your vote', () => {
  const options = postById('p04').poll!.options
  assert.deepEqual(pollPercentages(options, null), [25, 40, 35])
  assert.equal(pollPercentages(options, 0)[0], 27)
  assert.deepEqual(pollPercentages([{ votes: 0 }, { votes: 0 }], null), [0, 0])
})

test('mentions become names and the thanks card summary reads naturally', () => {
  assert.deepEqual(splitMentions('hi @{demo-kwame}!'), [{ text: 'hi ' }, { text: '@{demo-kwame}', uid: 'demo-kwame' }, { text: '!' }])
  assert.equal(thanksSummary('Rafa', 'Nadia', ['Kwame', 'Teo'], 4, false), 'Rafa, Kwame and 3 others thanked Nadia')
  assert.equal(thanksSummary('Rafa', 'Nadia', [], 1, true), 'Rafa and you thanked Nadia')
})

test('home seed is fictional, covers every post type and carries no real data', () => {
  const types = new Set(posts.map(post => post.type))
  for (const type of ['plain', 'thanks', 'challenge', 'poll', 'auto']) assert.ok(types.has(type as never), type)
  assert.equal(new Set(posts.filter(post => post.type === 'auto').map(post => post.auto!.kind)).size, 4)
  assert.equal(posts.length, 12)
  assert.ok(mockData.banners.length >= 2 && mockData.banners.length <= 3)
  assert.ok(posts.every(post => post.authorUid === 'nxtu' || post.authorUid.startsWith('demo-')))
  assert.ok(JSON.stringify(mockData).indexOf('@') === JSON.stringify(mockData).indexOf('@{'), 'no email addresses')
})
