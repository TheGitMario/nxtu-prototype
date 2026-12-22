import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { closeVaultStarter, emptySocial, inboxFor, ordersFor, requestVaultCheckout, saveShipping, setVaultOrderStatus, xcoinBalance, canManageVault, type SocialState, type SocialWorld } from '../src/services/socialState.ts'
import { addToBag, allSizesFor, defaultPick, featureOpens, orderPriceLine, starterNote, starterTotals, setLineQty, sizesFor, restoreLine, removeFromBag, lineProblem, missingChoice, preorderCount, saveFeature, saveProduct, saveStarter, saveStore, updateVault, vaultOf, findStyle, VAULT_SEED_ORDERS } from '../src/services/vault.ts'

// The Vault, adapted from Creative Services' wireframe v14. Fictional data only.
const world: SocialWorld = { ...mockData }
const lucia = mockData.people.find(p => p.uid === 'demo-lucia')!
const admin = mockData.people.find(p => p.uid === 'demo-ana')!
const team = mockData.people.find(p => p.uid === 'demo-vault')!
const address = { name: 'Lucía Demo', country: 'PT', postalCode: '1100-148', addressLines: 'Rua Fictícia', number: '12', extras: '', neighborhood: '', city: 'Lisboa', region: '', phone: '912345678', taxId: '' }

function withAddress(): SocialState {
  const r = saveShipping(world, emptySocial(), lucia, address)
  assert.ok(r.ok, r.ok ? '' : r.error.message)
  return r.ok ? r.state : emptySocial()
}
const add = (state: SocialState, line: Parameters<typeof addToBag>[3], storefront: 'Global' | 'Brazil' = 'Global') => {
  let error = ''
  const next = updateVault(state, v => { const r = addToBag(v, lucia.uid, storefront, line); error = r.error; return r.vault })
  return { state: next, error }
}

test('the Belong tee starts on Oversized Washed Black, still needs a size, and Bone has no XL', () => {
  const tee = findStyle(vaultOf(emptySocial()).products.find(p => p.id === 'belong'), 'Tee')
  assert.deepEqual(defaultPick(tee), { fit: 'Oversized', color: 'Washed Black', size: '' })
  assert.equal(missingChoice(tee, defaultPick(tee)), 'Choose a size')
  assert.deepEqual(allSizesFor(tee, 'Oversized'), ['S', 'M', 'L', 'XL'])
  assert.deepEqual(sizesFor(tee, 'Oversized', 'Bone'), ['S', 'M', 'L'])
  assert.equal(missingChoice(tee, {}), 'Choose a fit')
  assert.equal(missingChoice(tee, { fit: 'Oversized', color: 'Bone' }), 'Choose a size')
  assert.match(add(emptySocial(), { productId: 'belong', style: 'Tee', fit: 'Oversized', color: 'Bone', size: 'XL' }).error, /isn’t made/)
  assert.equal(lineProblem(vaultOf(emptySocial()), 'Global', { productId: 'belong', style: 'Tee', fit: 'Oversized', color: 'Bone', size: 'M' }), '')
})

test('checkout charges catalog prices, takes stock and clears the cart', () => {
  let { state } = add(withAddress(), { productId: 'belong', style: 'Hoodie', size: 'M' })
  ;({ state } = add(state, { productId: 'mug', style: 'Mug' }))
  const before = xcoinBalance(world, state, lucia.uid)
  const r = requestVaultCheckout(world, state, { viewer: lucia, storefront: 'Global', requestId: 'v1', confirmed: true })
  assert.ok(r.ok, r.ok ? '' : r.error.message); if (!r.ok) return
  assert.equal(xcoinBalance(world, r.state, lucia.uid), before - 650 - 220)
  assert.equal(findStyle(vaultOf(r.state).products.find(p => p.id === 'belong'), 'Hoodie')?.stock, 39)
  assert.deepEqual(vaultOf(r.state).bags['demo-lucia:Global'], [])
  assert.equal(r.state.orders.filter(o => o.spaceId === 'vault').length, 2)
  const again = requestVaultCheckout(world, r.state, { viewer: lucia, storefront: 'Global', requestId: 'v1', confirmed: true })
  assert.ok(again.ok && again.duplicate)
})

test('checkout needs an address, enough X-Coins and an open storefront', () => {
  const noAddress = add(emptySocial(), { productId: 'mug', style: 'Mug' }).state
  const a = requestVaultCheckout(world, noAddress, { viewer: lucia, storefront: 'Global', requestId: 'v2', confirmed: true })
  assert.ok(!a.ok && /shipping/.test(a.error.message))
  let { state } = add(withAddress(), { productId: 'suitcase', style: 'Suitcase' })
  ;({ state } = add(state, { productId: 'varsity', style: 'Jacket', size: 'L' }))
  const b = requestVaultCheckout(world, state, { viewer: lucia, storefront: 'Global', requestId: 'v3', confirmed: true })
  assert.ok(!b.ok && b.error.code === 'insufficient_balance')
  const closed = updateVault(add(withAddress(), { productId: 'mug', style: 'Mug' }).state, v => saveStore(v, 'Global', { ...v.stores.Global, open: false }))
  const c = requestVaultCheckout(world, closed, { viewer: lucia, storefront: 'Global', requestId: 'v4', confirmed: true })
  assert.ok(!c.ok && /closed/.test(c.error.message))
})

test('a hidden product or a switched-off size cannot be added', () => {
  const vault = vaultOf(emptySocial())
  const code = structuredClone(vault.products.find(p => p.id === 'code')!)
  code.styles[0].offSizes = ['L']
  const saved = saveProduct(vault, code)
  assert.equal(saved.error, '')
  assert.equal(lineProblem(saved.vault, 'Global', { productId: 'code', style: 'Tee', size: 'L' }), 'Size L is sold out.')
  assert.equal(lineProblem(saved.vault, 'Global', { productId: 'sling', style: 'Sling' }), 'This item is not in this storefront anymore.')
  assert.match(saveProduct(vault, { ...code, styles: [{ ...code.styles[0], was: 100 }] }).error, /old price/)
})

test('a pre-order counts toward the goal; calling it off refunds it and tells the buyer', () => {
  const { state } = add(withAddress(), { productId: 'sun', style: 'Sunglasses' })
  const before = xcoinBalance(world, state, lucia.uid)
  const r = requestVaultCheckout(world, state, { viewer: lucia, storefront: 'Global', requestId: 'p1', confirmed: true })
  assert.ok(r.ok); if (!r.ok) return
  assert.equal(r.data.preorderOnly, true)
  assert.equal(preorderCount(vaultOf(r.state), r.state.orders, 'sun'), 19)
  assert.ok(!closeVaultStarter(world, r.state, lucia, 'sun', 'cancelled').ok)
  const off = closeVaultStarter(world, r.state, team, 'sun', 'cancelled')
  assert.ok(off.ok); if (!off.ok) return
  assert.equal(xcoinBalance(world, off.state, lucia.uid), before)
  assert.equal(off.state.ledger.at(-1)?.why, 'vault_refund')
  assert.ok(inboxFor(world, off.state, lucia).some(row => row.target === 'vault' && /called off/.test(row.text)))
  assert.ok(lineProblem(vaultOf(off.state), 'Global', { productId: 'sun', style: 'Sunglasses' }))
})

test('the Vault team moves orders along; shipped needs a tracking code', () => {
  assert.ok(canManageVault(team) && canManageVault(admin) && !canManageVault(lucia))
  const order = VAULT_SEED_ORDERS[0]
  assert.ok(!setVaultOrderStatus(world, emptySocial(), lucia, order.id, 'packed').ok)
  const noCode = setVaultOrderStatus(world, emptySocial(), team, order.id, 'shipped')
  assert.ok(!noCode.ok && /tracking/.test(noCode.error.message))
  const shipped = setVaultOrderStatus(world, emptySocial(), team, order.id, 'shipped', 'BR-1234')
  assert.ok(shipped.ok); if (!shipped.ok) return
  const rafa = mockData.people.find(p => p.uid === 'demo-rafa')!
  assert.ok(inboxFor(world, shipped.state, rafa).some(row => /shipped\. Tracking BR-1234/.test(row.text)))
  assert.ok(ordersFor(world, shipped.state, rafa, rafa.uid).some(o => o.id === order.id))
})

test('a gift goes to someone else and lands in their Inbox', () => {
  const { state } = add(withAddress(), { productId: 'mug', style: 'Mug', giftUid: 'demo-teo' })
  const r = requestVaultCheckout(world, state, { viewer: lucia, storefront: 'Global', requestId: 'g1', confirmed: true })
  assert.ok(r.ok); if (!r.ok) return
  const teo = mockData.people.find(p => p.uid === 'demo-teo')!
  assert.ok(inboxFor(world, r.state, teo).some(row => row.target === 'vault' && /sent you Ceramic Mug/.test(row.text)))
})

test('banners and X-Starter goals check their limits', () => {
  const vault = vaultOf(emptySocial())
  assert.equal(saveFeature(vault, 'Global', { id: 'x', collection: '', eyebrow: '', title: '', line: '', image: 'xlbl' }).error, 'Add a title.')
  const three = saveFeature(vault, 'Global', { id: 'x', collection: '', eyebrow: 'New', title: 'Desk week', line: '', image: 'desk-mat' }).vault
  assert.equal(saveFeature(three, 'Global', { id: 'y', collection: '', eyebrow: 'New', title: 'One more', line: '', image: 'mug' }).error, 'Up to 3 banners per storefront.')
  assert.match(saveStarter(vault, 'mug', { goal: 0, startCount: 0, endsAt: null, status: 'open', pitch: '' }).error, /goal/)
})

test('adding the same thing twice raises its quantity; the stepper respects stock; undo puts a removed line back', () => {
  let { state } = add(emptySocial(), { productId: 'bomber', style: 'Jacket', size: 'M' })
  ;({ state } = add(state, { productId: 'bomber', style: 'Jacket', size: 'M' }))
  const bag = () => vaultOf(state).bags['demo-lucia:Global']
  assert.equal(bag().length, 1)
  assert.equal(bag()[0].qty, 2)
  const tooMany = setLineQty(vaultOf(state), lucia.uid, 'Global', 0, 9)
  assert.equal(tooMany.error, 'Only 8 left.')
  const removed = removeFromBag(vaultOf(state), lucia.uid, 'Global', 0)
  assert.equal(removed.bags['demo-lucia:Global'].length, 0)
  assert.equal(restoreLine(removed, lucia.uid, 'Global', 0, bag()[0]).bags['demo-lucia:Global'][0].qty, 2)
})

test('checkout charges for the quantity and takes that much stock', () => {
  let { state } = add(withAddress(), { productId: 'mug', style: 'Mug' })
  ;({ state } = add(state, { productId: 'mug', style: 'Mug' }))
  ;({ state } = add(state, { productId: 'code', style: 'Tee', size: 'L' }))
  state = updateVault(state, v => setLineQty(v, lucia.uid, 'Global', 1, 2).vault)
  const before = xcoinBalance(world, state, lucia.uid)
  const r = requestVaultCheckout(world, state, { viewer: lucia, storefront: 'Global', requestId: 'q1', confirmed: true })
  assert.ok(r.ok, r.ok ? '' : r.error.message); if (!r.ok) return
  assert.equal(xcoinBalance(world, r.state, lucia.uid), before - 220 * 2 - 420 * 2)
  assert.equal(findStyle(vaultOf(r.state).products.find(p => p.id === 'code'), 'Tee')?.stock, 23)
  assert.equal(r.state.orders.find(o => o.itemLabel === 'Ceramic Mug')?.qty, 2)
})

test('banners check their button and dates, and only live ones show', async () => {
  const { liveFeatures } = await import('../src/services/vault.ts')
  const vault = vaultOf(emptySocial())
  const base = vault.featured.Global[0]
  assert.equal(saveFeature(vault, 'Global', { ...base, buttonText: '' }).error, 'Add the button text.')
  assert.equal(saveFeature(vault, 'Global', { ...base, target: 'none', buttonText: '' }).error, '')
  assert.equal(saveFeature(vault, 'Global', { ...base, startsAt: '2027-01-10T00:00:00Z', endsAt: '2027-01-01T00:00:00Z' }).error, 'Until has to be after From.')
  const later = { ...base, id: 'later', startsAt: '2027-01-10T00:00:00Z' }
  assert.deepEqual(liveFeatures([base, later], Date.parse('2026-12-15T00:00:00Z')).map(f => f.id), [base.id])
})

test('round 3: US addresses use a state list and no separate house number', async () => {
  const { validateShipping } = await import('../src/services/shippingDetails.ts')
  const base = { name: 'Demo Person', country: 'US', postalCode: '90210', addressLines: '123 Demo Ave', number: '', extras: '', neighborhood: '', city: 'Beverly Hills', region: 'CA', phone: '+1 310 555 0100', taxId: '' }
  assert.deepEqual(validateShipping(base).errors, {})
  assert.equal(validateShipping({ ...base, region: 'Cordoba' }).errors.region, 'Pick the state from the list.')
  assert.equal(validateShipping({ ...base, neighborhood: 'Leftover' }).details.neighborhood, '')
  assert.equal(validateShipping({ ...base, country: '' }).errors.country, 'Choose a country.')
})

test('round 3: orders sort newest first, and a delivered item can be reviewed once for X-Coins', async () => {
  const { newestFirst, reviewableOrder, vaultSeed, REVIEW_REWARD } = await import('../src/services/vault.ts')
  const list = newestFirst([{ placedAt: '2026-12-02T10:00:00Z' }, { placedAt: '2026-12-21T10:00:00Z' }, { placedAt: '2021-03-15T12:00:00Z' }])
  assert.deepEqual(list.map(o => o.placedAt.slice(0, 10)), ['2026-12-21', '2026-12-02', '2021-03-15'])
  const vault = vaultSeed()
  const delivered = { id: 'o1', uid: 'u', spaceId: 'vault', status: 'delivered', productId: 'field', placedAt: '2026-11-18T00:00:00Z' }
  assert.equal(reviewableOrder(vault, [delivered], 'u', 'field')?.id, 'o1')
  assert.equal(reviewableOrder(vault, [{ ...delivered, status: 'shipped' }], 'u', 'field'), undefined)
  assert.equal(reviewableOrder({ ...vault, reviews: [{ id: 'r', uid: 'u', productId: 'field', key: 'cap', rating: 5, quote: '', at: '' }] }, [delivered], 'u', 'field'), undefined)
  assert.equal(REVIEW_REWARD, 5)
})

// Vale's Vault admin report, December 22.
test('admin QA: an X-Starter is only made once its goal is reached, and the totals count every pre-order', () => {
  const start = emptySocial(), vault = vaultOf(start)
  assert.deepEqual(starterTotals(vault, [], 'sun'), { count: 18, missing: 7, refund: 9000 })
  const early = closeVaultStarter(world, start, admin, 'sun', 'made')
  assert.ok(!early.ok && early.error.message === '7 more pre-orders to reach the goal before you can make it.')
  const lowered = updateVault(start, v => saveStarter(v, 'sun', { ...v.starter.sun, goal: 18 }).vault)
  const made = closeVaultStarter(world, lowered, admin, 'sun', 'made')
  assert.ok(made.ok); if (!made.ok) return
  assert.equal(made.data.count, 18)
  assert.equal(vaultOf(made.state).starter.sun.status, 'made')
  const off = closeVaultStarter(world, start, admin, 'sun', 'cancelled')
  assert.ok(off.ok); if (!off.ok) return
  assert.deepEqual([off.data.count, off.data.refund, off.data.refunded], [18, 9000, 0])
})

test('admin QA: a new X-Starter needs a closing date after today; an open one can keep its date', () => {
  const vault = vaultOf(emptySocial()), now = new Date(2026, 11, 22, 21, 30)
  const campaign = { goal: 25, startCount: 0, endsAt: '2026-12-01T23:59:00Z', status: 'open' as const, pitch: '' }
  assert.equal(saveStarter(vault, 'sleeve', campaign, now).error, 'Pick a closing date after today.')
  assert.equal(saveStarter(vault, 'sleeve', { ...campaign, endsAt: '2026-12-22T23:59:00Z' }, now).error, 'Pick a closing date after today.')
  assert.equal(saveStarter(vault, 'sun', { ...vault.starter.sun, endsAt: '2026-12-01T23:59:00Z' }, now).error, 'Pick a closing date after today.', 'editing an open one is checked too')
  const saved = saveStarter(vault, 'sleeve', { ...campaign, endsAt: '2026-12-23T23:59:00Z' }, now)
  assert.equal(saved.error, '')
  assert.equal(saveStarter(saved.vault, 'sleeve', { ...saved.vault.starter.sleeve, goal: 10 }, new Date(2027, 0, 5)).error, '')
})

test('admin QA: a pre-order row follows its X-Starter, so a refunded one stops saying it ships', () => {
  const { state } = add(withAddress(), { productId: 'sun', style: 'Sunglasses' })
  const r = requestVaultCheckout(world, state, { viewer: lucia, storefront: 'Global', requestId: 'p9', confirmed: true })
  assert.ok(r.ok); if (!r.ok) return
  const order = r.state.orders.at(-1)!
  assert.equal(order.detail, '')
  assert.equal(starterNote(order), 'Ships if the goal is reached')
  const off = closeVaultStarter(world, r.state, admin, 'sun', 'cancelled')
  assert.ok(off.ok); if (!off.ok) return
  const refunded = { ...order, status: vaultOf(off.state).orderStatus[order.id].status }
  assert.deepEqual([starterNote(refunded), orderPriceLine(refunded)], ['Called off · 500 X-Coins returned', ''])
  assert.equal(starterNote({ ...order, status: 'production' }), 'Goal reached')
})

test('admin QA: the banner list says where the button goes, and an empty Ships to keeps the last text', () => {
  const vault = vaultOf(emptySocial()), base = { id: 'x', eyebrow: 'New in', title: 'QA', line: '', image: 'xlbl' }
  assert.equal(featureOpens({ ...base, collection: '', target: 'starter' }), 'Opens X-Starter pre-orders')
  assert.equal(featureOpens({ ...base, collection: 'Sale', target: 'collection' }), 'Opens Sale')
  assert.equal(featureOpens({ ...base, collection: '', target: 'none' }), 'No button')
  assert.equal(featureOpens({ ...base, collection: 'XLBL' }), 'Opens XLBL')
  assert.equal(saveStore(vault, 'Brazil', { ...vault.stores.Brazil, shipsTo: '  ' }).stores.Brazil.shipsTo, 'Brazil only')
  assert.equal(saveStore(vault, 'Brazil', { ...vault.stores.Brazil, shipsTo: 'São Paulo' }).stores.Brazil.shipsTo, 'São Paulo')
})
