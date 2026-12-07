import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { applyFilter, visiblePosts } from '../src/services/feedLogic.ts'
import {
  allPosts, balanceFor, bannersFor, cancelScheduled, counterDelta, createPost, createReply, emptySocial, itemBalance, joinThanks, POST_CLOCK, postSocial, publishScheduled, rewardLeft,
  scheduledFor, takeChallenge, xcoinBalance, pollEndsAt,
  type AddOn, type Outcome, type PostInput, type SocialState, type SocialWorld,
} from '../src/services/socialState.ts'

const world: SocialWorld = { people: mockData.people, itemTypes: mockData.itemTypes, posts: [...mockData.posts, ...mockData.incomingPosts], groups: mockData.groups, replies: mockData.replies, thanksJoins: mockData.thanksJoins, startingBalances: mockData.startingBalances }
const person = (key: string) => mockData.people.find(item => item.uid === `demo-${key}`)!
const lucia = person('lucia'), nadia = person('nadia'), rafa = person('rafa'), ana = person('ana'), kwame = person('kwame'), teo = person('teo')
const guest = { uid: 'demo-guest', roles: ['guest' as const] }
let n = 0
const key = () => `req-${++n}`
const plain: AddOn = { kind: 'none' }
const input = (over: Partial<PostInput> & { viewer?: PostInput['viewer'] } = {}): PostInput =>
  ({ requestId: key(), viewer: lucia, groupId: null, body: 'Hello from the composer.', photos: 0, addOn: plain, lock: null, putInBanner: false, scheduledFor: null, ...over })
function must<T>(outcome: Outcome<T>) { assert.ok(outcome.ok, outcome.ok ? '' : outcome.error.message); return outcome }
const errorOf = (outcome: Outcome<unknown>) => { assert.ok(!outcome.ok); return outcome.error }
const challenge = (over: Partial<Extract<AddOn, { kind: 'challenge' }>> = {}): AddOn =>
  ({ kind: 'challenge', template: 'Two words please.', photoRequired: false, minWords: 2, maxWords: 10, replies: 'public', endsAt: null, reward: null, ...over })
const poll = (over: Partial<Extract<AddOn, { kind: 'poll' }>> = {}): AddOn => ({ kind: 'poll', options: ['Churros', 'Empanadas'], endsAt: pollEndsAt('3d', POST_CLOCK), ...over })
const feed = (state: SocialState, viewer = lucia) => visiblePosts([...state.posts, ...world.posts], world.groups, viewer.uid)

test('a plain post goes live at once, at the top of the feed, newest first even above the queued posts', () => {
  const made = must(createPost(world, emptySocial(), input({ body: '  A fresh post.  ' })))
  assert.equal(made.data.scheduled, false)
  const top = feed(made.state)[0]
  assert.equal(top.id, made.data.ref)
  assert.equal(top.body, 'A fresh post.')
  assert.equal(top.type, 'plain')
  assert.equal(top.authorUid, lucia.uid)
  const times = feed(made.state).map(post => Date.parse(post.publishedAt))
  assert.deepEqual(times, [...times].sort((a, b) => b - a))
  assert.ok(Date.parse(top.publishedAt) > Date.parse(world.posts.find(post => post.id === 'q02')!.publishedAt), 'above the two queued posts')
  assert.equal(counterDelta(made.state, lucia.uid, 'posts'), 1)
})

test('an empty post, a too long post and photo-only posts', () => {
  assert.equal(errorOf(createPost(world, emptySocial(), input({ body: '   ' }))).code, 'validation_failed')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ body: 'x'.repeat(4001) }))).code, 'validation_failed')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ body: '', photos: 11 }))).code, 'validation_failed')
  const photoOnly = must(createPost(world, emptySocial(), input({ body: '', photos: 2 })))
  assert.equal(photoOnly.state.posts[0].photos, 2)
})

test('double submit: the same request key makes one post, the second call changes nothing', () => {
  const first = must(createPost(world, emptySocial(), input({ requestId: 'dbl' })))
  const second = must(createPost(world, first.state, input({ requestId: 'dbl' })))
  assert.equal(second.duplicate, true)
  assert.equal(second.state, first.state)
  assert.equal(second.data.ref, first.data.ref)
  assert.equal(second.state.posts.length, 1)
})

test('thank: coins leave your balance, reach the person, two ledger lines, counters go up', () => {
  const made = must(createPost(world, emptySocial(), input({ viewer: rafa, body: 'You saved my sprint.', addOn: { kind: 'thanks', toUid: nadia.uid, coins: 20 } })))
  const post = made.state.posts[0]
  assert.equal(post.type, 'thanks')
  assert.deepEqual(post.thanks, { toUid: nadia.uid, coins: 20, joinerUids: [], joinCount: 0, totalCoins: 20, latestLines: [] })
  assert.equal(xcoinBalance(world, made.state, rafa.uid), 980)
  assert.equal(xcoinBalance(world, made.state, nadia.uid), 520)
  assert.deepEqual(made.state.ledger.map(entry => [entry.uid, entry.delta, entry.balanceAfter, entry.why, entry.otherUid]), [[rafa.uid, -20, 980, 'thanks_sent', nadia.uid], [nadia.uid, 20, 520, 'thanks_received', rafa.uid]])
  assert.ok(made.state.ledger.every(entry => entry.refId === post.id && entry.itemTypeId === 'xcoin'))
  assert.equal(counterDelta(made.state, rafa.uid, 'thanksGiven'), 1)
  assert.equal(counterDelta(made.state, nadia.uid, 'thanksReceived'), 1)
  assert.equal(made.data.balanceAfter, 980)
  const social = postSocial(world, made.state, post, nadia, [])
  assert.equal(social.thanks?.totalCoins, 20)
})

test('thank: zero coins writes no ledger lines', () => {
  const made = must(createPost(world, emptySocial(), input({ addOn: { kind: 'thanks', toUid: nadia.uid, coins: 0 } })))
  assert.equal(made.state.ledger.length, 0)
  assert.equal(xcoinBalance(world, made.state, lucia.uid), 1550)
})

test('thank: never more than you hold, exactly what you hold is fine, and a failed send changes nothing', () => {
  const state = emptySocial()
  const over = createPost(world, state, input({ viewer: rafa, addOn: { kind: 'thanks', toUid: nadia.uid, coins: 1001 } }))
  assert.equal(errorOf(over).code, 'insufficient_balance')
  assert.equal(state.posts.length, 0)
  assert.equal(state.ledger.length, 0)
  const all = must(createPost(world, state, input({ viewer: rafa, addOn: { kind: 'thanks', toUid: nadia.uid, coins: 1000 } })))
  assert.equal(xcoinBalance(world, all.state, rafa.uid), 0)
  const again = createPost(world, all.state, input({ viewer: rafa, addOn: { kind: 'thanks', toUid: nadia.uid, coins: 1 } }))
  assert.equal(errorOf(again).code, 'insufficient_balance', 'a balance never goes below zero')
  for (const coins of [-5, 2.5, Number.NaN]) assert.equal(errorOf(createPost(world, state, input({ addOn: { kind: 'thanks', toUid: nadia.uid, coins } }))).code, 'validation_failed')
})

test('thank: you cannot thank yourself, a stranger, or schedule it', () => {
  assert.equal(errorOf(createPost(world, emptySocial(), input({ addOn: { kind: 'thanks', toUid: lucia.uid, coins: 0 } }))).code, 'validation_failed')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ addOn: { kind: 'thanks', toUid: 'demo-nobody', coins: 0 } }))).code, 'not_found')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ addOn: { kind: 'thanks', toUid: nadia.uid, coins: 10 }, scheduledFor: new Date(POST_CLOCK + 86_400_000).toISOString() }))).code, 'validation_failed')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ body: '', addOn: { kind: 'thanks', toUid: nadia.uid, coins: 0 } }))).code, 'validation_failed', 'needs a line')
})

test('a new thanks card works like any other: others say thanks too, the person thanked replies', () => {
  const made = must(createPost(world, emptySocial(), input({ viewer: rafa, body: 'Thank you for the review.', addOn: { kind: 'thanks', toUid: nadia.uid, coins: 10 } })))
  const id = made.data.ref
  assert.ok(allPosts(world, made.state).some(post => post.id === id))
  const joined = must(joinThanks(world, made.state, { requestId: key(), postId: id, uid: teo.uid, line: 'Me too.', coins: 10 }))
  assert.equal(xcoinBalance(world, joined.state, nadia.uid), 520)
  const answered = must(createReply(world, joined.state, { requestId: key(), postId: id, viewer: nadia, body: 'Anytime.', photos: 0, quotedReplyId: null }))
  assert.equal(answered.state.replies[0].byThanked, true)
})

test('only admins can add a reward, lock a post or put it in the banner, and a failed try changes nothing', () => {
  const rewarded = challenge({ reward: { itemTypeId: 'xcoin', amountEach: 20, maxPeople: 5 } })
  for (const over of [{ addOn: rewarded }, { lock: { itemTypeId: 'candy_cane' as const, amount: 3 } }, { putInBanner: true }]) {
    for (const viewer of [lucia, nadia, kwame]) {
      const state = emptySocial()
      assert.equal(errorOf(createPost(world, state, input({ viewer, ...over }))).code, 'forbidden')
      assert.deepEqual(state, emptySocial())
    }
  }
  assert.equal(must(createPost(world, emptySocial(), input({ viewer: ana, addOn: rewarded }))).state.posts[0].reward?.amountEach, 20)
})

test('guests and candidates cannot post at all', () => {
  assert.equal(errorOf(createPost(world, emptySocial(), input({ viewer: guest }))).code, 'forbidden')
})

test('lock it: plain posts only, sane amounts, and it behaves like a seeded locked post', () => {
  const made = must(createPost(world, emptySocial(), input({ viewer: ana, lock: { itemTypeId: 'candy_cane', amount: 3 } })))
  assert.deepEqual(made.state.posts[0].lock, { itemTypeId: 'candy_cane', amount: 3 })
  for (const amount of [0, -1, 1.5, 100_001]) assert.equal(errorOf(createPost(world, emptySocial(), input({ viewer: ana, lock: { itemTypeId: 'candy_cane', amount } }))).code, 'validation_failed')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ viewer: ana, addOn: poll(), lock: { itemTypeId: 'candy_cane', amount: 3 } }))).code, 'validation_failed')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ viewer: ana, lock: { itemTypeId: 'gold_bar' as 'xcoin', amount: 3 } }))).code, 'validation_failed')
})

test('put in the banner: newest first, three at most, the last one steps down, never when scheduled', () => {
  assert.equal(bannersFor(mockData.banners, emptySocial()).length, 3)
  const one = must(createPost(world, emptySocial(), input({ viewer: ana, body: 'Big news\nsecond line', putInBanner: true })))
  const banners = bannersFor(mockData.banners, one.state)
  assert.equal(banners.length, 3)
  assert.deepEqual(banners.map(banner => banner.order), [1, 2, 3])
  assert.equal(banners[0].title, 'Big news')
  assert.equal(banners[0].postId, one.data.ref)
  assert.equal(banners[0].lastEditedByUid, ana.uid)
  assert.deepEqual(banners.slice(1).map(banner => banner.id), ['b1', 'b2'], 'the oldest seed banner steps down at the three-banner cap')
  const two = must(createPost(world, one.state, input({ viewer: ana, body: 'Even newer', putInBanner: true })))
  assert.deepEqual(bannersFor(mockData.banners, two.state).map(banner => banner.title).slice(0, 2), ['Even newer', 'Big news'])
  const three = must(createPost(world, two.state, input({ viewer: ana, body: 'Newest again', putInBanner: true })))
  assert.equal(bannersFor(mockData.banners,three.state).length,3)
  assert.ok(!bannersFor(mockData.banners,three.state).some(b=>b.id==='b3'))
  assert.equal(errorOf(createPost(world, emptySocial(), input({ viewer: ana, putInBanner: true, scheduledFor: new Date(POST_CLOCK + 86_400_000).toISOString() }))).code, 'validation_failed')
})

test('challenge: rules are checked, the post shows what was set, and "No limit" is allowed', () => {
  const made = must(createPost(world, emptySocial(), input({ body: 'Show your desk.', addOn: challenge({ template: ' A photo and 5 words. ', photoRequired: true, minWords: 5, maxWords: null, replies: 'private', endsAt: new Date(POST_CLOCK + 3 * 86_400_000).toISOString() }) })))
  const post = made.state.posts[0]
  assert.equal(post.type, 'challenge')
  assert.deepEqual([post.challenge?.template, post.challenge?.photoRequired, post.challenge?.minWords, post.challenge?.maxWords, post.challenge?.replies, post.challenge?.endsLabel, post.challenge?.takenCount], ['A photo and 5 words.', true, 5, null, 'private', 'Ends Dec 6', 0])
  assert.equal(post.reward, undefined)
  for (const bad of [challenge({ template: '  ' }), challenge({ minWords: -1 }), challenge({ minWords: 501 }), challenge({ minWords: 10, maxWords: 5 }), challenge({ maxWords: 0 }), challenge({ endsAt: new Date(POST_CLOCK - 1000).toISOString() })]) {
    assert.equal(errorOf(createPost(world, emptySocial(), input({ addOn: bad }))).code, 'validation_failed')
  }
  assert.equal(errorOf(createPost(world, emptySocial(), input({ body: '', addOn: challenge() }))).code, 'validation_failed')
})

test('reward: any item an admin defines pays out, once per person, stops after N, and every payment is in the ledger', () => {
  const made = must(createPost(world, emptySocial(), input({ viewer: ana, body: 'Door 4.', addOn: challenge({ reward: { itemTypeId: 'candy_cane', amountEach: 2, maxPeople: 1 } }) })))
  const id = made.data.ref
  assert.deepEqual(made.state.posts[0].reward, { itemTypeId: 'candy_cane', amountEach: 2, maxPeople: 1, paidCount: 0 })
  assert.equal(rewardLeft(made.state, made.state.posts[0]), 1)
  const first = must(takeChallenge(world, made.state, { requestId: key(), postId: id, uid: lucia.uid, text: 'hello world', photo: false }))
  assert.deepEqual(first.data.reward, { itemTypeId: 'candy_cane', amount: 2, ranOut: false })
  assert.equal(first.data.balanceAfter, 4)
  assert.equal(itemBalance(world, first.state, lucia.uid, 'candy_cane'), 4)
  assert.equal(balanceFor(world, first.state, lucia.uid).candy_cane, 4)
  assert.equal(balanceFor(world, first.state, lucia.uid).xcoin, 1550, 'X-Coins untouched')
  assert.deepEqual(first.state.ledger.map(entry => [entry.uid, entry.itemTypeId, entry.delta, entry.balanceAfter, entry.why, entry.otherUid]), [[lucia.uid, 'candy_cane', 2, 4, 'reward', 'nxtu']])
  const second = must(takeChallenge(world, first.state, { requestId: key(), postId: id, uid: nadia.uid, text: 'hello again', photo: false }))
  assert.deepEqual(second.data.reward, { itemTypeId: 'candy_cane', amount: 0, ranOut: true })
  assert.equal(second.state.ledger.length, 1, 'nothing paid after the limit')
  assert.equal(errorOf(takeChallenge(world, second.state, { requestId: key(), postId: id, uid: lucia.uid, text: 'hello world', photo: false })).code, 'validation_failed', 'once per person')
})

test('reward: X-Coins still pay through the same path, and bad rewards are refused', () => {
  const made = must(createPost(world, emptySocial(), input({ viewer: ana, addOn: challenge({ reward: { itemTypeId: 'xcoin', amountEach: 20, maxPeople: null } }) })))
  const taken = must(takeChallenge(world, made.state, { requestId: key(), postId: made.data.ref, uid: lucia.uid, text: 'hello world', photo: false }))
  assert.equal(taken.data.balanceAfter, 1570)
  assert.equal(rewardLeft(taken.state, taken.state.posts[0]), null, 'no limit')
  for (const reward of [{ itemTypeId: 'xcoin' as const, amountEach: 0, maxPeople: null }, { itemTypeId: 'xcoin' as const, amountEach: 10_001, maxPeople: null }, { itemTypeId: 'xcoin' as const, amountEach: 5, maxPeople: 0 }, { itemTypeId: 'gold_bar' as 'xcoin', amountEach: 5, maxPeople: 1 }]) {
    assert.equal(errorOf(createPost(world, emptySocial(), input({ viewer: ana, addOn: challenge({ reward }) }))).code, 'validation_failed')
  }
})

test('poll: 2 to 4 different options, a future end, and the label reads like the seed', () => {
  const made = must(createPost(world, emptySocial(), input({ body: 'Best snack?', addOn: poll({ options: [' Churros ', 'Empanadas', 'Brigadeiros'] }) })))
  const post = made.state.posts[0]
  assert.equal(post.type, 'poll')
  assert.deepEqual(post.poll?.options, [{ label: 'Churros', votes: 0 }, { label: 'Empanadas', votes: 0 }, { label: 'Brigadeiros', votes: 0 }])
  assert.equal(post.poll?.endsLabel, 'Ends in 3 days')
  assert.equal(must(createPost(world, emptySocial(), input({ addOn: poll({ endsAt: pollEndsAt('1w', POST_CLOCK) }) }))).state.posts[0].poll?.endsLabel, 'Ends in 1 week')
  assert.match(must(createPost(world, emptySocial(), input({ addOn: poll({ endsAt: '2026-12-10T15:30:00.000Z' }) }))).state.posts[0].poll!.endsLabel, /^Ends Dec 10 · 15:30 UTC$/)
  for (const bad of [poll({ options: ['Only one'] }), poll({ options: ['a', 'b', 'c', 'd', 'e'] }), poll({ options: ['a', ' '] }), poll({ options: ['Same', 'same'] }), poll({ endsAt: new Date(POST_CLOCK).toISOString() }), poll({ endsAt: 'not a date' })]) {
    assert.equal(errorOf(createPost(world, emptySocial(), input({ addOn: bad }))).code, 'validation_failed')
  }
  assert.equal(errorOf(createPost(world, emptySocial(), input({ body: '', addOn: poll() }))).code, 'validation_failed', 'needs a question')
})

test('post in a group: members only, and an invite-only group stays hidden from everyone else', () => {
  assert.equal(errorOf(createPost(world, emptySocial(), input({ groupId: 'g-bookclub' }))).code, 'forbidden')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ groupId: 'g-nope' }))).code, 'not_found')
  const made = must(createPost(world, emptySocial(), input({ viewer: kwame, groupId: 'g-bookclub', body: 'January pick is up.' })))
  assert.ok(feed(made.state, kwame).some(post => post.id === made.data.ref))
  assert.ok(!feed(made.state, lucia).some(post => post.id === made.data.ref), 'Lucía is not a member')
  assert.ok(applyFilter(feed(made.state, kwame), 'Groups').some(post => post.id === made.data.ref))
})

test('schedule: waiting posts stay out of the feed, only the author sees them, Post now publishes once', () => {
  const when = new Date(POST_CLOCK + 86_400_000).toISOString()
  const made = must(createPost(world, emptySocial(), input({ body: 'For tomorrow.', scheduledFor: when })))
  assert.equal(made.data.scheduled, true)
  assert.equal(made.state.posts.length, 0)
  assert.ok(!feed(made.state).some(post => post.id === made.data.ref))
  assert.equal(counterDelta(made.state, lucia.uid, 'posts'), 0)
  assert.deepEqual(scheduledFor(made.state, lucia.uid).map(item => item.post.id), [made.data.ref])
  assert.deepEqual(scheduledFor(made.state, nadia.uid), [])
  assert.equal(errorOf(publishScheduled(made.state, { requestId: key(), uid: nadia.uid, postId: made.data.ref })).code, 'forbidden')
  assert.equal(errorOf(cancelScheduled(made.state, { uid: nadia.uid, postId: made.data.ref })).code, 'forbidden')
  const live = must(publishScheduled(made.state, { requestId: 'go', uid: lucia.uid, postId: made.data.ref }))
  assert.equal(live.state.scheduled.length, 0)
  assert.equal(live.state.posts.length, 1)
  assert.equal(feed(live.state)[0].id, made.data.ref)
  assert.equal(counterDelta(live.state, lucia.uid, 'posts'), 1)
  const retry = must(publishScheduled(live.state, { requestId: 'go', uid: lucia.uid, postId: made.data.ref }))
  assert.equal(retry.duplicate, true)
  assert.equal(retry.state.posts.length, 1)
  assert.equal(errorOf(publishScheduled(live.state, { requestId: key(), uid: lucia.uid, postId: made.data.ref })).code, 'not_found')
})

test('schedule: cancel removes it for good, past times are refused, and a repeated schedule call makes one', () => {
  const when = new Date(POST_CLOCK + 3_600_000).toISOString()
  const first = must(createPost(world, emptySocial(), input({ requestId: 'sch', scheduledFor: when })))
  const again = must(createPost(world, first.state, input({ requestId: 'sch', scheduledFor: when })))
  assert.equal(again.state.scheduled.length, 1)
  assert.equal(again.data.scheduled, true)
  const cancelled = must(cancelScheduled(first.state, { uid: lucia.uid, postId: first.data.ref }))
  assert.equal(cancelled.state.scheduled.length, 0)
  assert.equal(cancelled.state.posts.length, 0)
  assert.equal(errorOf(cancelScheduled(cancelled.state, { uid: lucia.uid, postId: first.data.ref })).code, 'not_found')
  for (const past of [new Date(POST_CLOCK).toISOString(), new Date(POST_CLOCK - 86_400_000).toISOString(), 'soon']) {
    assert.equal(errorOf(createPost(world, emptySocial(), input({ scheduledFor: past }))).code, 'validation_failed')
  }
})

test('a scheduled poll counts its length from when it goes out, and a scheduled challenge can end after that', () => {
  const when = new Date(POST_CLOCK + 86_400_000).toISOString()
  const made = must(createPost(world, emptySocial(), input({ scheduledFor: when, addOn: poll({ endsAt: pollEndsAt('3d', Date.parse(when)) }) })))
  assert.equal(made.state.scheduled[0].post.poll?.endsLabel, 'Ends in 3 days')
  assert.equal(errorOf(createPost(world, emptySocial(), input({ scheduledFor: when, addOn: challenge({ endsAt: new Date(POST_CLOCK + 3_600_000).toISOString() }) }))).code, 'validation_failed', 'ends before it goes out')
})

test('new posts can be replied to, and replies raise the counter', () => {
  const made = must(createPost(world, emptySocial(), input()))
  const replied = must(createReply(world, made.state, { requestId: key(), postId: made.data.ref, viewer: nadia, body: 'Nice.', photos: 0, quotedReplyId: null }))
  assert.equal(replied.state.replies.length, 1)
  assert.equal(counterDelta(replied.state, nadia.uid, 'replies'), 1)
})

test('counters only go up, and a fresh demo starts clean', () => {
  const thanked = must(createPost(world, emptySocial(), input({ addOn: { kind: 'thanks', toUid: nadia.uid, coins: 5 } })))
  const joined = must(joinThanks(world, thanked.state, { requestId: key(), postId: 'p01', uid: lucia.uid, line: 'Thank you too.', coins: 0 }))
  assert.equal(counterDelta(joined.state, lucia.uid, 'thanksGiven'), 2)
  assert.equal(counterDelta(joined.state, nadia.uid, 'thanksReceived'), 2)
  const fresh = emptySocial()
  assert.deepEqual([fresh.posts, fresh.scheduled, fresh.banners, fresh.counters, fresh.ledger, fresh.itemDelta], [[], [], [], {}, [], {}])
})

test('every value a composer post carries is invented: only demo people', () => {
  const made = must(createPost(world, emptySocial(), input({ viewer: rafa, addOn: { kind: 'thanks', toUid: nadia.uid, coins: 10 } })))
  assert.ok(made.state.posts.every(post => post.authorUid.startsWith('demo-')))
  assert.ok(made.state.ledger.every(entry => entry.uid.startsWith('demo-') && (entry.otherUid.startsWith('demo-') || entry.otherUid === 'nxtu')))
})
