import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { awardsFor, balanceFor, createPost, createReply, emptySocial, inboxFor, joinThanks, ledgerFor, markInboxDone, markInboxRead, profileCounters, recordReaction, syncTrophyAwards, takeChallenge, type Outcome, type PostInput, type SocialWorld } from '../src/services/socialState.ts'
const world: SocialWorld = { ...mockData, posts: [...mockData.posts, ...mockData.incomingPosts] }
const person = (key: string) => mockData.people.find(person => person.uid === `demo-${key}`)!
const lucia = person('lucia'), priya = person('priya'), ana = person('ana'), nadia = person('nadia'), rafa = person('rafa')
function must<T>(result: Outcome<T>) { assert.ok(result.ok, result.ok ? '' : result.error.message); return result }
const input = (over: Partial<PostInput> = {}): PostInput => ({ requestId: 'post', viewer: lucia, body: 'A fictional post', groupId: null, photos: 0, addOn: { kind: 'none' }, lock: null, putInBanner: false, scheduledFor: null, ...over })

test('reply and mention notifications reach the right persona, quote owner and thread, never self', () => {
  const post = must(createPost(world, emptySocial(), input()))
  const reply = must(createReply(world, post.state, { requestId: 'reply', viewer: priya, postId: post.data.ref, body: 'Thanks @{demo-ana}', photos: 0, quotedReplyId: null }))
  const row = inboxFor(world, reply.state, lucia).find(row => row.postId === post.data.ref)!
  assert.equal(row.kind, 'reply'); assert.equal(row.replyId, reply.data.ref); assert.equal(row.needsAction, true)
  assert.ok(inboxFor(world, reply.state, ana).some(row => row.kind === 'mention' && row.replyId === reply.data.ref))
  assert.ok(!inboxFor(world, reply.state, priya).some(row => row.replyId === reply.data.ref))
  const quote = must(createReply(world, reply.state, { requestId: 'quote', viewer: ana, postId: post.data.ref, body: 'Good idea', photos: 0, quotedReplyId: reply.data.ref }))
  assert.ok(inboxFor(world, quote.state, priya).some(row => row.replyId === quote.data.ref))
})
test('read and done are distinct, per-person, persist through another action, reset clears both', () => {
  const row = inboxFor(world, emptySocial(), lucia).find(row => row.needsAction)!
  let state = markInboxRead(emptySocial(), lucia.uid, [row.id])
  assert.equal(inboxFor(world, state, lucia).find(item => item.id === row.id)?.needsAction, true)
  state = markInboxDone(state, lucia.uid, [row.id])
  state = must(createReply(world, state, { requestId: 'reply', viewer: priya, postId: 'p03', body: 'Hello', photos: 0, quotedReplyId: null })).state
  assert.equal(inboxFor(world, state, lucia).find(item => item.id === row.id)?.needsAction, false)
  assert.deepEqual(state.inboxRead[nadia.uid], undefined)
  assert.deepEqual(emptySocial().inboxRead, {}); assert.deepEqual(emptySocial().inboxDone, {})
})
test('reactions group actors per target and undo removes the contribution, no self notices', () => {
  const made = must(createPost(world, emptySocial(), input()))
  let state = recordReaction(world, made.state, priya, made.data.ref, true)
  state = recordReaction(world, state, ana, made.data.ref, true)
  state = recordReaction(world, state, priya, made.data.ref, true)
  let rows = inboxFor(world, state, lucia).filter(row => row.kind === 'reactions' && row.postId === made.data.ref)
  assert.equal(rows.length, 1); assert.deepEqual(rows[0].actorUids, [priya.uid, ana.uid])
  state = markInboxRead(state, lucia.uid, [rows[0].id])
  state = recordReaction(world, state, priya, made.data.ref, false)
  assert.equal(state.inboxRead[lucia.uid].includes(rows[0].id), false)
  state = recordReaction(world, state, ana, made.data.ref, false)
  state = recordReaction(world, state, lucia, made.data.ref, true)
  rows = inboxFor(world, state, lucia).filter(row => row.kind === 'reactions' && row.postId === made.data.ref)
  assert.equal(rows.length, 0)
})
test('thanks notifications include zero-coin thanks and joins, retries never duplicate and ledger is private', () => {
  const sent = must(createPost(world, emptySocial(), input({ viewer: rafa, addOn: { kind: 'thanks', toUid: lucia.uid, coins: 20 } })))
  const retry = must(createPost(world, sent.state, input({ viewer: rafa, addOn: { kind: 'thanks', toUid: lucia.uid, coins: 20 } })))
  assert.equal(inboxFor(world, retry.state, lucia).filter(row => row.postId === sent.data.ref).length, 1)
  const joined = must(joinThanks(world, retry.state, { requestId: 'join', postId: sent.data.ref, uid: ana.uid, line: 'Me too', coins: 0 }))
  assert.equal(inboxFor(world, joined.state, lucia).filter(row => row.postId === sent.data.ref).length, 2)
  assert.equal(ledgerFor(joined.state, lucia, lucia.uid).length, 1)
  assert.equal(ledgerFor(joined.state, ana, lucia.uid).length, 1)
  assert.equal(balanceFor(world, joined.state, lucia.uid).xcoin, 1570)
  assert.equal(profileCounters(world, joined.state, lucia.uid).thanksReceived, 25)
})
test('threshold trophies unlock once with stable date and Inbox row, seeded counts stay intact', () => {
  let state = emptySocial()
  assert.equal(awardsFor(world, state, lucia.uid).length, 9)
  assert.equal(awardsFor(world, state, nadia.uid).length, 6)
  state = must(takeChallenge(world, state, { requestId: 'take', uid: lucia.uid, postId: 'p02', text: 'My desk has a festive lamp', photo: true })).state
  state = syncTrophyAwards(world, state)
  assert.equal(profileCounters(world, state, lucia.uid).challengesTaken, 10)
  const award = awardsFor(world, state, lucia.uid).find(award => award.trophyId === 'challenge-10')!
  assert.ok(award)
  state = syncTrophyAwards(world, { ...state, seq: state.seq + 10 })
  assert.deepEqual(awardsFor(world, state, lucia.uid).find(item => item.trophyId === award.trophyId), award)
  assert.equal(inboxFor(world, state, lucia).filter(row => row.trophyId === award.trophyId).length, 1)
  assert.equal(awardsFor(world, state, nadia.uid).length, 6)
})
test('any-item reward creates one ledger line and Inbox heads-up naming its item', () => {
  const post = must(createPost(world, emptySocial(), input({ viewer: ana, addOn: { kind: 'challenge', template: 'Two words', photoRequired: false, minWords: 2, maxWords: null, replies: 'public', endsAt: null, reward: { itemTypeId: 'candy_cane', amountEach: 2, maxPeople: 1 } } })))
  const entry = must(takeChallenge(world, post.state, { requestId: 'take', uid: lucia.uid, postId: post.data.ref, text: 'Two words', photo: false }))
  const reward = inboxFor(world, entry.state, lucia).find(row => row.kind === 'reward')!
  assert.equal(reward.itemTypeId, 'candy_cane'); assert.equal(reward.delta, 2)
  assert.equal(ledgerFor(entry.state, lucia, lucia.uid)[0].balanceAfter, 4)
  assert.equal(balanceFor(world, entry.state, lucia.uid).candy_cane, 4)
})
test('private group and private challenge content never leak through notification reads or reactions', () => {
  let state = recordReaction(world, emptySocial(), lucia, 'p09', true)
  assert.equal(state.reactionNotices.length, 0)
  const privatePost = must(createPost(world, state, input({ viewer: ana, addOn: { kind: 'challenge', template: 'Two words', photoRequired: false, minWords: 2, maxWords: null, replies: 'private', endsAt: null, reward: null } })))
  const entry = must(takeChallenge(world, privatePost.state, { requestId: 'private', uid: priya.uid, postId: privatePost.data.ref, text: 'Private @{demo-lucia}', photo: false }))
  assert.ok(!inboxFor(world, entry.state, lucia).some(row => row.postId === privatePost.data.ref))
  state = recordReaction(world, entry.state, lucia, entry.data.ref, true)
  assert.equal(state.reactionNotices.length, 0)
  assert.ok(inboxFor(world, state, ana).some(row => row.postId === privatePost.data.ref))
})
test('ledger is newest first with timestamps; failed overspend leaves no notification or entry', () => {
  const first = must(createPost(world, emptySocial(), input({ addOn: { kind: 'thanks', toUid: priya.uid, coins: 10 } })))
  const second = must(createPost(world, first.state, input({ requestId: 'second', addOn: { kind: 'thanks', toUid: ana.uid, coins: 20 } })))
  const entries = ledgerFor(second.state, lucia, lucia.uid)
  assert.equal(entries[0].delta, -20); assert.equal(entries[1].delta, -10)
  assert.ok(entries.every(entry => entry.publishedAt))
  const failed = createPost(world, second.state, input({ requestId: 'fail', addOn: { kind: 'thanks', toUid: ana.uid, coins: 999999 } }))
  assert.equal(failed.ok, false); assert.equal(second.state.ledger.length, 4)
})
