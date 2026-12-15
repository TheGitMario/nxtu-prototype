import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData, spaceMaker } from '../src/mock/mockData.ts'
import { emptySocial, requestSpaceSpend, saveShipping, shippingFor, ordersFor, giveSpaceItem, submitSpace, whoIsLooking, spaceBalance, balanceFor, joinThanks, type SocialWorld, type Outcome } from '../src/services/socialState.ts'
const world: SocialWorld = { ...mockData, people: [...mockData.people, spaceMaker], posts: [...mockData.posts, ...mockData.incomingPosts] }
const lucia = mockData.people[0], nadia = mockData.people[1], maker = spaceMaker, admin = mockData.people.find(p => p.uid === 'demo-ana')!
const details = { name:'Demo Recipient', addressLines:'Fiction Lane', number:'12', extras:'', neighborhood:'Bela Vista', city:'Demo City', region:'SP', postalCode:'01310-100', country:'BR', phone:'+55 1100000000', taxId:'529.982.247-25' }
function must<T>(result: Outcome<T>) { assert.ok(result.ok, result.ok ? '' : result.error.message); return result }
function error<T>(result: Outcome<T>) { assert.ok(!result.ok); return result.error.code }
const spend = (itemId = 'wallpapers', requestId = 'purchase') => ({ viewer: lucia, spaceId: 'vault', itemId, requestId, confirmed: true })
const submission = { name: 'Demo Space', link: 'https://space.example/app', picture: 'https://space.example/cover.png', opensWith: 'bars_off' as const, endsAt: null, permissions: { whoIsLooking: true, items: true, postInHome: false }, givePerPersonMax: 10 }

test('Vault catalog comes from seven fictional items; digital redemption needs no shipping and commits one ledger/order', () => {
  assert.equal(mockData.storeItems.length, 7)
  const result = must(requestSpaceSpend(world, emptySocial(), spend()))
  assert.equal(result.data.balanceAfter, 1500)
  assert.equal(result.state.orders[0].itemLabel, 'Phone wallpaper pack')
  assert.equal(result.state.ledger[0].delta, -50)
  assert.equal(result.state.ledger[0].why, 'space_spend')
  assert.equal(result.state.ledger[0].refType, 'space')
  assert.equal(Object.keys(result.state.shipping).length, 0)
})
test('physical redemption requires manually entered fictional details; shipping alone charges nothing', () => {
  const state = emptySocial()
  assert.equal(error(requestSpaceSpend(world, state, spend('tee'))), 'validation_failed')
  const saved = must(saveShipping(world, state, lucia, details)).state
  assert.equal(saved.ledger.length, 0)
  const order = must(requestSpaceSpend(world, saved, spend('tee')))
  assert.equal(order.data.balanceAfter, 950)
  assert.equal(order.state.orders.length, 1)
  assert.equal(order.state.shipping[lucia.uid].city, 'Demo City')
  assert.equal(error(saveShipping(world, state, lucia, { ...details, taxId: '' })), 'validation_failed')
})
test('NXTU cancellation, bad catalog ids, strangers, guests and revoked permission cannot move balances', () => {
  const state = emptySocial()
  assert.equal(error(requestSpaceSpend(world, state, { ...spend(), confirmed: false })), 'validation_failed')
  assert.equal(error(requestSpaceSpend(world, state, spend('unknown'))), 'validation_failed')
  assert.equal(error(requestSpaceSpend(world, state, { ...spend(), viewer: { uid: 'stranger', roles: ['member'] } })), 'forbidden')
  const denied = { ...world, people: [{ ...lucia, roles: ['guest' as const] }] }
  assert.equal(error(requestSpaceSpend(denied, state, spend())), 'forbidden')
  const revoked = { ...world, spaces: mockData.spaces.map(s => ({ ...s, permissions: { ...s.permissions, items: false } })) }
  assert.equal(error(requestSpaceSpend(revoked, state, spend())), 'forbidden')
  assert.equal(state.ledger.length, 0)
})
test('double tap and retries return the original result even after other balance changes; changed intent is rejected', () => {
  const first = must(requestSpaceSpend(world, emptySocial(), spend()))
  const second = must(requestSpaceSpend(world, first.state, spend()))
  assert.equal(second.state, first.state)
  assert.deepEqual(second.data.balanceAfter, first.data.balanceAfter)
  assert.equal(second.duplicate, true)
  const later = must(requestSpaceSpend(world, second.state, spend('wallpapers', 'second')))
  const retry = must(requestSpaceSpend(world, later.state, spend()))
  assert.equal(retry.data.balanceAfter, 1500)
  assert.equal(balanceFor(world, retry.state, lucia.uid).xcoin, 1450)
  assert.equal(error(requestSpaceSpend(world, retry.state, spend('stickers'))), 'request_key_reused')
  assert.equal(error(requestSpaceSpend(world, retry.state, { ...spend(), viewer: nadia })), 'request_key_reused')
})
test('competing redemptions use the latest shared balance; exact balance succeeds and overspend changes nothing', () => {
  let state = emptySocial()
  for (let i = 0; i < 31; i++) state = must(requestSpaceSpend(world, state, spend('wallpapers', `exact-${i}`))).state
  assert.equal(balanceFor(world, state, lucia.uid).xcoin, 0)
  assert.equal(error(requestSpaceSpend(world, state, spend('wallpapers', 'over'))), 'insufficient_balance')
  assert.equal(state.ledger.length, 31)
  assert.equal(state.orders.length, 31)
  assert.equal(state.ledger.reduce((sum, e) => sum + e.delta, 1550), 0)
})
test('a social thanks and a Space spend share one balance and cannot overspend each other', () => {
  const state = must(requestSpaceSpend(world, emptySocial(), spend())).state
  const result = joinThanks(world, state, { requestId: 'thanks-after-spend', uid: lucia.uid, postId: mockData.posts.find(p => p.thanks && p.authorUid !== lucia.uid && p.thanks.toUid !== lucia.uid)!.id, line: 'Demo thanks', coins: 1501 })
  assert.equal(error(result), 'insufficient_balance')
})
test('XForest planting commits once, costs 200, tracks fictional House and shares balances across persona switches', () => {
  const input = { viewer: lucia, spaceId: 'xforest', confirmed: true, requestId: 'tree' }
  const first = must(requestSpaceSpend(world, emptySocial(), input))
  assert.equal(first.state.plantings.length, 1)
  assert.equal(first.state.plantings[0].house, 'Tachyon')
  assert.equal(first.state.orders.length, 0)
  assert.equal(first.data.balanceAfter, 1350)
  assert.equal(must(requestSpaceSpend(world, first.state, input)).state.plantings.length, 1)
  assert.equal(balanceFor(world, first.state, nadia.uid).xcoin, 500)
  assert.equal(Object.values(mockData.forest).reduce((a,b)=>a+b,0), 12)
})
test('shipping and orders stay private; shipped seed survives while reset removes live orders and details', () => {
  const state = must(saveShipping(world, emptySocial(), lucia, details)).state
  const bought = must(requestSpaceSpend(world, state, spend('tee'))).state
  assert.equal(shippingFor(bought, nadia, lucia.uid), null)
  assert.deepEqual(ordersFor(world, bought, nadia, lucia.uid), [])
  assert.equal(ordersFor(world, bought, lucia, lucia.uid).length, 2)
  assert.equal(ordersFor(world, emptySocial(), lucia, lucia.uid)[0].status, 'shipped')
  assert.equal(shippingFor(emptySocial(), lucia, lucia.uid), null)
})
test('Space identity and balance are capability gated; unreviewed, expired and placeholder apps get nothing', () => {
  assert.equal(whoIsLooking(world, lucia, 'vault')?.displayName, lucia.displayName)
  assert.equal(spaceBalance(world, emptySocial(), lucia, 'vault', 'xcoin'), 1550)
  for (const spaces of [mockData.spaces.map(s=>({...s,reviewed:false})), mockData.spaces.map(s=>({...s,endsAt:'2026-01-01T00:00:00Z'}))]) {
    const blocked = {...world,spaces}
    assert.equal(whoIsLooking(blocked,lucia,'vault'),null)
    assert.equal(spaceBalance(blocked,emptySocial(),lucia,'vault','xcoin'),null)
    assert.equal(error(requestSpaceSpend(blocked,emptySocial(),spend())),'forbidden')
  }
  assert.equal(whoIsLooking(world,lucia,'standin-0'),null)
})
test('Space give cap is cumulative per person, covers every item and writes one ledger entry per grant', () => {
  const enabled = { ...world, spaces: mockData.spaces.map(s => ({ ...s, givePerPersonMax: 5 })) }
  const input = { viewer: lucia, spaceId: 'vault', item: 'candy_cane' as const, amount: 3, requestId: 'give' }
  const first = must(giveSpaceItem(enabled, emptySocial(), input))
  assert.equal(balanceFor(world,first.state,lucia.uid).candy_cane,5)
  assert.equal(must(giveSpaceItem(enabled,first.state,input)).state,first.state)
  assert.equal(error(giveSpaceItem(enabled,first.state,{...input,item:'xcoin',requestId:'overcap'})),'limit_reached')
  const exact = must(giveSpaceItem(enabled,first.state,{...input,item:'arena_token',amount:2,requestId:'exactcap'}))
  assert.equal(exact.state.ledger.length,2)
  assert.equal(error(giveSpaceItem(world,emptySocial(),input)),'limit_reached')
  assert.equal(error(giveSpaceItem(enabled,emptySocial(),{...input,amount:NaN})),'validation_failed')
})
test('Space Makers and admins submit apps pending code review; members cannot spoof a grant or connect code', () => {
  for (const viewer of [maker,admin]) {
    const result = must(submitSpace(world,emptySocial(),viewer,submission,'submit'))
    assert.equal(result.state.submissions[0].status,'pending_review')
    assert.equal(result.state.ledger.length,0)
    assert.equal(must(submitSpace(world,result.state,viewer,submission,'submit')).state.submissions.length,1)
    assert.equal(error(submitSpace(world,result.state,viewer,{...submission,name:'Changed intent'},'submit')),'request_key_reused')
    assert.equal(whoIsLooking(world,viewer,result.data.ref),null)
  }
  assert.equal(error(submitSpace(world,emptySocial(),{...lucia,roles:['admin']},submission,'forged')),'forbidden')
  assert.equal(error(submitSpace(world,emptySocial(),maker,{...submission,link:'https://real-site.com'},'real')),'validation_failed')
  assert.equal(error(submitSpace(world,emptySocial(),maker,{...submission,permissions:{...submission.permissions,postInHome:true}},'post')),'validation_failed')
})
