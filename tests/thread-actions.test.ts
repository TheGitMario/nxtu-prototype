import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import {
  autoCountLine, balanceFor, canSeeReply, challengeChecks, countWords, createReply, emptySocial, hasTaken, joinThanks, mentionsToTokens, postSocial,
  replyCountFor, rewardLeft, sayHiPrefill, takeChallenge, thankedReply, thanksParticipants, thanksView, visibleReplies, xcoinBalance,
  type Outcome, type SocialState, type SocialWorld,
} from '../src/services/socialState.ts'

const world: SocialWorld = { posts: [...mockData.posts, ...mockData.incomingPosts], groups: mockData.groups, replies: mockData.replies, thanksJoins: mockData.thanksJoins, startingBalances: mockData.startingBalances }
const post = (id: string) => world.posts.find(item => item.id === id)!
const person = (key: string) => mockData.people.find(item => item.uid === `demo-${key}`)!
const lucia = person('lucia'), nadia = person('nadia'), ana = person('ana'), priya = person('priya'), eugenia = person('eugenia')
let n = 0
const key = () => `req-${++n}`
function must<T>(outcome: Outcome<T>): { state: SocialState; data: T; duplicate: boolean } {
  assert.ok(outcome.ok, outcome.ok ? '' : outcome.error.message)
  return outcome
}
const errorOf = (outcome: Outcome<unknown>) => { assert.ok(!outcome.ok); return outcome.error }
const photoWords = 'my festive desk has fairy lights and a plant'

test('thread seed: replies are oldest first, quotes resolve, reply counts never go below what is shown', () => {
  for (const item of world.posts) {
    const shown = visibleReplies(world, emptySocial(), item, lucia)
    assert.ok(shown.length <= item.replyCount, `${item.id} shows ${shown.length} of ${item.replyCount}`)
    const times = shown.map(reply => Date.parse(reply.publishedAt))
    assert.deepEqual(times, [...times].sort((a, b) => a - b))
    for (const reply of shown) if (reply.quotedReplyId) assert.ok(shown.some(other => other.id === reply.quotedReplyId && other.postId === item.id), `${reply.id} quotes a reply on the same post`)
  }
  assert.ok(mockData.replies.every(reply => reply.authorUid.startsWith('demo-')), 'only invented people')
})

test('a new reply lands last, counts once, and a retry with the same request key adds nothing', () => {
  const first = must(createReply(world, emptySocial(), { requestId: 'same', postId: 'p03', viewer: lucia, body: '  Try the JDK first.  ', photos: 0, quotedReplyId: null }))
  const shown = visibleReplies(world, first.state, post('p03'), lucia)
  assert.equal(shown.at(-1)!.body, 'Try the JDK first.')
  assert.equal(shown.at(-1)!.authorUid, lucia.uid)
  assert.equal(replyCountFor(first.state, post('p03'), lucia), post('p03').replyCount + 1)
  const retry = must(createReply(world, first.state, { requestId: 'same', postId: 'p03', viewer: lucia, body: 'Try the JDK first.', photos: 0, quotedReplyId: null }))
  assert.equal(retry.duplicate, true)
  assert.equal(retry.state.replies.length, 1)
})

test('replying to a reply quotes it, one level only', () => {
  const quoted = must(createReply(world, emptySocial(), { requestId: key(), postId: 'p03', viewer: lucia, body: 'Thanks Kwame.', photos: 0, quotedReplyId: 'r07' }))
  assert.equal(quoted.state.replies[0].quotedReplyId, 'r07')
  assert.equal(errorOf(createReply(world, emptySocial(), { requestId: key(), postId: 'p03', viewer: lucia, body: 'x', photos: 0, quotedReplyId: 'r01' })).code, 'validation_failed', 'a reply from another post cannot be quoted')
})

test('reply validation: empty, too long, unknown post, invite-only group stay closed to non-members', () => {
  const base = { requestId: key(), postId: 'p03', viewer: lucia, body: 'hi', photos: 0, quotedReplyId: null }
  assert.equal(errorOf(createReply(world, emptySocial(), { ...base, requestId: key(), body: '   ' })).code, 'validation_failed')
  assert.ok(createReply(world, emptySocial(), { ...base, requestId: key(), body: '', photos: 1 }).ok, 'a photo alone is enough')
  assert.equal(errorOf(createReply(world, emptySocial(), { ...base, requestId: key(), body: 'a'.repeat(4001) })).code, 'validation_failed')
  assert.equal(errorOf(createReply(world, emptySocial(), { ...base, requestId: key(), postId: 'nope' })).code, 'not_found')
  assert.equal(errorOf(createReply(world, emptySocial(), { ...base, requestId: key(), postId: 'p09' })).code, 'forbidden', 'Lucia is not in the book club')
  assert.ok(createReply(world, emptySocial(), { ...base, requestId: key(), postId: 'p09', viewer: person('kwame') }).ok)
})

test('thanks thread: the recipient’s replies are marked Thanked and show on the card, nobody else’s', () => {
  const byNadia = must(createReply(world, emptySocial(), { requestId: key(), postId: 'p01', viewer: nadia, body: 'Anytime.', photos: 0, quotedReplyId: null }))
  assert.equal(byNadia.state.replies[0].byThanked, true)
  assert.equal(thankedReply(world, byNadia.state, post('p01'))!.body, 'Anytime.', 'the latest answer is the one on the card')
  const byLucia = must(createReply(world, emptySocial(), { requestId: key(), postId: 'p01', viewer: lucia, body: 'Well deserved.', photos: 0, quotedReplyId: null }))
  assert.equal(byLucia.state.replies[0].byThanked, false)
  assert.equal(thankedReply(world, byLucia.state, post('p01'))!.id, 'r03', 'the seeded answer stays')
  assert.equal(thankedReply(world, emptySocial(), post('p03')), null)
})

test('thanks participants: who thanked first, with coins that add up to the card total', () => {
  const list = thanksParticipants(world, emptySocial(), post('p01'))
  assert.equal(list[0].uid, 'demo-rafa')
  assert.equal(list[0].coins, 20)
  assert.equal(list.length, 1 + post('p01').thanks!.joinCount)
  assert.equal(list.reduce((sum, item) => sum + item.coins, 0), post('p01').thanks!.totalCoins)
})

test('Say thanks too moves coins once: giver down, recipient up, two ledger lines, card grows', () => {
  const sent = must(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'Thank you Nadia.', coins: 20 }))
  assert.equal(xcoinBalance(world, sent.state, lucia.uid), 1530)
  assert.equal(xcoinBalance(world, sent.state, nadia.uid), 520)
  assert.equal(sent.state.ledger.length, 2)
  assert.deepEqual(sent.state.ledger.map(entry => [entry.uid, entry.delta, entry.why]), [[lucia.uid, -20, 'thanks_sent'], [nadia.uid, 20, 'thanks_received']])
  assert.deepEqual(sent.state.ledger.map(entry => entry.balanceAfter), [1530, 520])
  const view = thanksView(sent.state, post('p01'))!
  assert.equal(view.joinCount, 5)
  assert.equal(view.totalCoins, 110)
  assert.equal(postSocial(world, sent.state, post('p01'), lucia, []).thanks?.coinGivers, 6)
  assert.deepEqual(view.latestLines[0], { uid: lucia.uid, line: 'Thank you Nadia.' })
  assert.equal(view.latestLines.length, 2)
  assert.ok(view.joinerUids.includes(lucia.uid))
  assert.equal(balanceFor(world, sent.state, lucia.uid).candy_cane, 2, 'other items untouched')
})

test('Say thanks too with no coins writes no ledger line', () => {
  const sent = must(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'Thanks.', coins: 0 }))
  assert.equal(sent.state.ledger.length, 0)
  assert.equal(postSocial(world, sent.state, post('p01'), lucia, []).thanks?.coinGivers, 5)
  assert.equal(xcoinBalance(world, sent.state, lucia.uid), 1550)
})

test('a retried or double-tapped send never pays twice', () => {
  const input = { requestId: 'tap-tap', postId: 'p01', uid: lucia.uid, line: 'Thank you.', coins: 50 }
  const first = must(joinThanks(world, emptySocial(), input))
  const second = must(joinThanks(world, first.state, input))
  assert.equal(second.duplicate, true)
  assert.equal(xcoinBalance(world, second.state, lucia.uid), 1500)
  assert.equal(second.state.ledger.length, 2)
  assert.equal(errorOf(joinThanks(world, first.state, { ...input, requestId: key() })).code, 'validation_failed', 'a new request from the same person is also refused')
})

test('coins can never exceed what you hold, and a balance never goes below zero', () => {
  const over = errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'x', coins: 1551 }))
  assert.equal(over.code, 'insufficient_balance')
  assert.ok(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'x', coins: 1550 }).ok, 'the whole balance is allowed')
  const poor = errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: eugenia.uid, line: 'x', coins: 501 }))
  assert.equal(poor.code, 'insufficient_balance')
  for (const coins of [-1, 1.5, Number.NaN]) assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'x', coins })).code, 'validation_failed')
})

test('the person thanked and the thanker never get Say thanks too; lines must be 1 to 280 characters', () => {
  assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: nadia.uid, line: 'x', coins: 0 })).code, 'forbidden')
  assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: 'demo-rafa', line: 'x', coins: 0 })).code, 'validation_failed')
  assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: 'demo-kwame', line: 'x', coins: 0 })).code, 'validation_failed', 'Kwame already joined in the seed')
  assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: '  ', coins: 0 })).code, 'validation_failed')
  assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'a'.repeat(281), coins: 0 })).code, 'validation_failed')
  assert.equal(errorOf(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p03', uid: lucia.uid, line: 'x', coins: 0 })).code, 'not_found', 'only thanks posts take joins')
})

test('challenge checks show only the rules this challenge has, and Send needs them all', () => {
  const challenge = post('p02').challenge!
  assert.equal(countWords('  one two   three '), 3)
  assert.equal(countWords(''), 0)
  assert.equal(challengeChecks(challenge, photoWords, false).met, false, 'photo required')
  assert.equal(challengeChecks(challenge, 'too short', true).met, false, 'minimum words')
  assert.equal(challengeChecks(challenge, 'word '.repeat(41), true).tooLong, true)
  assert.equal(challengeChecks(challenge, photoWords, true).met, true)
  const noPhoto = { ...challenge, photoRequired: false, maxWords: null }
  assert.equal(challengeChecks(noPhoto, 'five words are enough here', false).met, true)
  assert.equal(challengeChecks(noPhoto, 'word '.repeat(500), false).met, true, 'no limit means no limit')
})

test('taking a reward challenge pays 20 once, adds your entry to the thread and the ledger says NXTU paid it', () => {
  const taken = must(takeChallenge(world, emptySocial(), { requestId: key(), postId: 'p02', uid: lucia.uid, text: photoWords, photo: true }))
  assert.deepEqual(taken.data.reward, { itemTypeId: 'xcoin', amount: 20, ranOut: false })
  assert.equal(taken.data.balanceAfter, 1570)
  assert.equal(xcoinBalance(world, taken.state, lucia.uid), 1570)
  assert.deepEqual(taken.state.ledger.map(entry => [entry.uid, entry.delta, entry.why, entry.otherUid]), [[lucia.uid, 20, 'reward', 'nxtu']])
  assert.equal(hasTaken(world, taken.state, 'p02', lucia.uid), true)
  assert.equal(hasTaken(world, emptySocial(), 'p02', lucia.uid), false)
  assert.equal(rewardLeft(taken.state, post('p02')), 18)
  assert.equal(visibleReplies(world, taken.state, post('p02'), lucia).at(-1)!.entry, true)
  const social = postSocial(world, taken.state, post('p02'), lucia, [])
  assert.deepEqual([social.taken, social.takenCount, social.rewardLeft], [true, 32, 18])
  assert.equal(errorOf(takeChallenge(world, taken.state, { requestId: key(), postId: 'p02', uid: lucia.uid, text: photoWords, photo: true })).code, 'validation_failed', 'once per person')
  const retry = must(takeChallenge(world, taken.state, { requestId: [...Object.keys(taken.state.receipts)][0], postId: 'p02', uid: lucia.uid, text: photoWords, photo: true }))
  assert.equal(retry.duplicate, true)
  assert.equal(xcoinBalance(world, retry.state, lucia.uid), 1570, 'a retry never pays twice')
})

test('Send is refused until the rules are met', () => {
  const refused = errorOf(takeChallenge(world, emptySocial(), { requestId: key(), postId: 'p02', uid: lucia.uid, text: 'short', photo: false }))
  assert.equal(refused.code, 'validation_failed')
  assert.match(refused.message, /photo/)
  assert.equal(xcoinBalance(world, emptySocial(), lucia.uid), 1550)
})

test('a reward stops after N people: the entry still counts, nothing is paid', () => {
  let state = emptySocial()
  const capped = { ...world, posts: world.posts.map(item => item.id === 'p02' ? { ...item, reward: { ...item.reward!, paidCount: 49 } } : item) }
  const people = ['lucia', 'priya', 'ana']
  const results = people.map(who => {
    const out = must(takeChallenge(capped, state, { requestId: key(), postId: 'p02', uid: `demo-${who}`, text: photoWords, photo: true }))
    state = out.state
    return out.data.reward
  })
  assert.deepEqual(results[0], { itemTypeId: 'xcoin', amount: 20, ranOut: false })
  assert.deepEqual(results[1], { itemTypeId: 'xcoin', amount: 0, ranOut: true })
  assert.deepEqual(results[2], { itemTypeId: 'xcoin', amount: 0, ranOut: true })
  assert.equal(state.ledger.length, 1)
  assert.equal(xcoinBalance(capped, state, 'demo-priya'), 500)
  assert.equal(rewardLeft(state, capped.posts.find(item => item.id === 'p02')!), 0)
  assert.equal(hasTaken(capped, state, 'p02', 'demo-priya'), true)
})

test('private challenge replies reach their writer, the challenge author and admins only', () => {
  const privatePost = { ...post('p02'), challenge: { ...post('p02').challenge!, replies: 'private' as const } }
  const privateWorld = { ...world, posts: world.posts.map(item => item.id === 'p02' ? privatePost : item) }
  const taken = must(takeChallenge(privateWorld, emptySocial(), { requestId: key(), postId: 'p02', uid: lucia.uid, text: photoWords, photo: true }))
  const entry = taken.state.replies[0]
  assert.equal(canSeeReply(privatePost, entry, lucia), true)
  assert.equal(canSeeReply(privatePost, entry, priya), true, 'Priya wrote the challenge')
  assert.equal(canSeeReply(privatePost, entry, ana), true, 'admin')
  assert.equal(canSeeReply(privatePost, entry, person('teo')), false)
  assert.equal(replyCountFor(taken.state, privatePost, person('teo')), privatePost.replyCount, 'nobody’s count leaks a private reply')
  assert.equal(replyCountFor(taken.state, privatePost, lucia), privatePost.replyCount + 1)
  assert.equal(canSeeReply(post('p02'), entry, person('teo')), true, 'public replies are public')
})

test('automatic post buttons: Say hi greets by first name, counts grow by one when you tapped', () => {
  assert.equal(sayHiPrefill(post('p06')), 'Welcome, Eugenia!')
  assert.equal(autoCountLine(post('p06'), []), '7 said hi')
  assert.equal(autoCountLine(post('p06'), ['👋']), '8 said hi')
  assert.equal(autoCountLine(post('p07'), ['🎂']), '13 wishes')
  assert.equal(autoCountLine(post('p10'), []), null)
  assert.equal(autoCountLine(post('p03'), []), null)
})

test('mentions typed as @Name are stored as @{uid}, longest name first', () => {
  const people = mockData.people
  assert.equal(mentionsToTokens('thanks @Kwame Owusu and @Ana Silva!', people), 'thanks @{demo-kwame} and @{demo-ana}!')
  assert.equal(mentionsToTokens('no mention', people), 'no mention')
})

test('coins and replies are shared across personas, balances stay per person', () => {
  const sent = must(joinThanks(world, emptySocial(), { requestId: key(), postId: 'p01', uid: ana.uid, line: 'Thanks!', coins: 10 }))
  assert.equal(xcoinBalance(world, sent.state, ana.uid), 490)
  assert.equal(xcoinBalance(world, sent.state, lucia.uid), 1550)
  assert.equal(thanksView(sent.state, post('p01'))!.joinCount, 5, 'everyone sees the grown card')
  assert.equal(emptySocial().ledger.length, 0, 'reset demo starts clean')
})
