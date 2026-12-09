import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { searchDemo, rememberSearch } from '../src/services/search.ts'
import { emptySocial, createPost, publishScheduled, type SocialWorld, type PostInput } from '../src/services/socialState.ts'
const world: SocialWorld = { posts: [...mockData.posts, ...mockData.incomingPosts], groups: mockData.groups, replies: mockData.replies, thanksJoins: mockData.thanksJoins, startingBalances: mockData.startingBalances }
const held = mockData.startingBalances['demo-lucia']
const find = (q: string, state = emptySocial(), uid = 'demo-lucia', balance = held) => searchDemo(mockData, world, state, uid, q, balance)
test('directory includes all 28 fictional people; names, accents, skills, city, timezone, House and interests match', () => {
  assert.equal(find('').filter(row => row.kind === 'People').length, 28)
  for (const [q, uid] of [['lucia martin','lucia'],['Build pipelines','nadia'],['Madrid','lucia'],['Europe/Madrid','lucia'],['Tachyon','kwame'],['Drawing','eugenia']]) assert.ok(find(q).some(row => row.id === `demo-${uid}`), q)
  assert.equal(find('zzzz-unmatched').length, 0)
})
test('shared interest results order people before explicitly tagged groups without guessing tags', () => {
  const rows = find('Drawing')
  assert.equal(rows[0].kind, 'People'); assert.ok(rows.some(row => row.id === 'g-pixel'))
  assert.ok(find('Football').some(row => row.id === 'g-football'))
  assert.ok(!find('APIs').some(row => row.kind === 'Groups'))
})
test('search never leaks invite-only posts, private replies or locked body matches', () => {
  assert.ok(find('Night Shift').some(row => row.id === 'g-bookclub'))
  assert.ok(!find('December pick').some(row => row.id === 'p09'))
  assert.ok(find('December pick', emptySocial(), 'demo-nadia').some(row => row.id === 'p09'))
  assert.ok(!find('Door 5').some(row => row.id === 'p05'))
  assert.ok(find('Door 5', emptySocial(), 'demo-lucia', { ...held, candy_cane: 3 }).some(row => row.id === 'p05'))
  const state = emptySocial(); state.replies.push({ ...mockData.replies[0], body: 'unsearchable-private-reply' })
  assert.equal(find('unsearchable-private-reply', state).length, 0)
})
test('post search resolves mentions, challenge prompts, anonymous poll options and fixture pages/events', () => {
  assert.ok(find('Kwame').some(row => row.id === 'p03'))
  assert.ok(find('festive desk').some(row => row.id === 'p02'))
  assert.ok(find('Empanadas').some(row => row.id === 'p04'))
  assert.ok(find('Vault').some(row => row.kind === 'Spaces'))
  assert.ok(find(mockData.upNext[0].title).some(row => row.kind === 'Events'))
})
test('live posts appear immediately; scheduled drafts stay out until published; reset removes live results', () => {
  const input: PostInput = { requestId: 'search-create', viewer: mockData.people[0], body: 'Unique live search needle', groupId: null, photos: 0, addOn: { kind: 'none' }, lock: null, putInBanner: false, scheduledFor: null }
  const live = createPost(world, emptySocial(), input); assert.ok(live.ok)
  assert.ok(find('Unique live search needle', live.state).some(row => row.kind === 'Posts'))
  const scheduled = createPost(world, live.state, { ...input, requestId: 'search-schedule', body: 'Unique scheduled needle', scheduledFor: '2026-12-05T15:00:00Z' }); assert.ok(scheduled.ok)
  assert.equal(find('Unique scheduled needle', scheduled.state).length, 0)
  const published = publishScheduled(scheduled.state, { uid: 'demo-lucia', requestId: 'publish', postId: scheduled.data.ref }); assert.ok(published.ok)
  assert.ok(find('Unique scheduled needle', published.state).some(row => row.kind === 'Posts'))
  assert.equal(find('Unique live search needle').length, 0)
})
test('recent searches stay bounded, trimmed and accent/case deduplicated in memory', () => {
  assert.deepEqual(rememberSearch(['Lucía', 'React'], ' lucia '), ['lucia', 'React'])
  assert.equal(rememberSearch(['a','b','c','d','e'], 'new').length, 5)
  assert.deepEqual(rememberSearch(['React'], '  '), ['React'])
})
