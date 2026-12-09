import assert from 'node:assert/strict'
import test from 'node:test'
import { calendarMonth } from '../src/services/eventPresentation.ts'
import { mockData, spaceMaker } from '../src/mock/mockData.ts'
import { itemInventory, releaseLedger, settleSeasonItems } from '../src/services/releaseItems.ts'
import { administer, emptySocial, maskedProfileDetails, requestSpaceSpend, returnedSubmissions, showProfileDetail, submissionsFor, submitSpace } from '../src/services/socialState.ts'
import { clientByline, updateHighlights, anniversaryDate } from '../src/services/profileStory.ts'

const person = (id: string) => mockData.people.find(person => person.uid === 'demo-' + id)!
const member = person('lucia'), wizard = person('rafa'), admin = person('ana'), nadia = person('nadia'), vault = person('vault')

test('Monday-first Calendar covers an entire month and handles year and leap-day boundaries', () => {
  const december = calendarMonth('2026-12-08')
  assert.equal(december.label, 'December 2026')
  assert.equal(december.days.length, 35)
  assert.equal(december.days[0], '2026-11-30')
  assert.equal(december.days.at(-1), '2027-01-03')
  assert.equal(calendarMonth('2026-12-08', 1).key, '2027-01')
  assert.ok(calendarMonth('2024-03-15', -1).days.includes('2024-02-29'))
})

test('Private profile fields are masked, scoped, and audited when shown', () => {
  const state = emptySocial()
  assert.equal(maskedProfileDetails(mockData, state, member, nadia.uid), null)
  assert.equal(maskedProfileDetails(mockData, state, vault, nadia.uid), null)
  assert.ok(maskedProfileDetails(mockData, state, vault, member.uid)?.rows.every(row => !row.field.endsWith('Email')))
  assert.equal(maskedProfileDetails(mockData, state, wizard, nadia.uid)?.rows.find(row => row.field === 'phone')?.value, '+234 ••• ••• 0142')
  assert.equal(maskedProfileDetails(mockData, state, wizard, nadia.uid)?.rows.find(row => row.field === 'street')?.value, 'Lagos, Nigeria · street hidden')
  assert.equal(showProfileDetail(mockData, state, member, nadia.uid, 'phone').ok, false)
  const shown = showProfileDetail(mockData, state, wizard, nadia.uid, 'phone', 1)
  assert.equal(shown.ok, true)
  if (!shown.ok) return
  assert.equal(shown.data, '+234 000 000 0142')
  assert.deepEqual(shown.state.audit[0], { id:'private-show-1', actorUid: wizard.uid, action: 'show_private_detail', target: nadia.uid, reason: 'phone', at: '1970-01-01T00:00:00.001Z' })
})

test('Your items hides season leftovers, records one expiration, and shows both sides of a purchase', () => {
  const purchased = requestSpaceSpend(mockData, emptySocial(), { viewer:member, requestId:'purchase', spaceId:'vault', itemId:'wallpapers', confirmed:true })
  assert.ok(purchased.ok)
  const ledger = releaseLedger(mockData,purchased.state,member,member.uid).filter(entry => entry.orderId === purchased.data.ref)
  assert.deepEqual(ledger.map(entry => entry.delta), [-50,1])
  assert.deepEqual(releaseLedger(mockData,purchased.state,wizard,member.uid), [])
  const now = Date.parse('2027-01-02T00:00:00Z')
  const after = settleSeasonItems(mockData,purchased.state,now)
  assert.equal(settleSeasonItems(mockData,after,now), after)
  assert.ok(!itemInventory(mockData,after,admin,member.uid,now).some(item => item.id === 'candy_cane'))
  assert.equal(releaseLedger(mockData,after,admin,member.uid).filter(row => row.why === 'season_end').length, 1)
})

test('Story pins need an explicit replacement at three, and client names track current approval', () => {
  assert.equal(updateHighlights(['a','b','c'],'d'),null)
  assert.deepEqual(updateHighlights(['a','b','c'],'d','b'),['a','d','c'])
  assert.deepEqual(updateHighlights(['a','b','c'],'a'),['b','c'])
  assert.equal(clientByline({showClient:true,clientId:'a'},[{id:'a',name:'Client',allowed:false}]),'a client')
  assert.equal(anniversaryDate('2024-02-29',1).toISOString().slice(0,10),'2025-02-28')
})

test('Your items scales past the 16-item layout and hides items a person never held', () => {
  const definitions = Array.from({length:60},(_,i) => ({ id:'test-'+i, name:'Item '+i, icon:'preset:badge', showInTopBar:false }))
  const balances = {...mockData.startingBalances[member.uid],...Object.fromEntries(definitions.slice(0,16).map(item => [item.id,1]))}
  const world = {...mockData,itemTypes:[...mockData.itemTypes,...definitions],startingBalances:{...mockData.startingBalances,[member.uid]:balances}}
  const items = itemInventory(world,emptySocial(),member,member.uid)
  assert.equal(items.filter(item => item.id.startsWith('test-')).length,16)
  assert.ok(items.some(item => item.id==='test-15'))
  assert.ok(!items.some(item => item.id==='test-59'))
})

test('Full Release uses four Houses and the board membership records', () => {
  assert.deepEqual([...new Set(mockData.profiles.map(profile => profile.house))].sort(), ['Chronos','Forge','Quantum','Tachyon'])
  assert.deepEqual(mockData.forest,{Tachyon:5,Chronos:3,Forge:2,Quantum:2})
  const lucia = mockData.profiles.find(profile => profile.uid==='demo-lucia')!
  assert.deepEqual([lucia.roleTitle,lucia.xteamerSince],['Senior React Native Developer','2021-03-15'])
  assert.equal(mockData.profiles.find(profile => profile.uid==='demo-nadia')?.xteamerSince,'2019-08-15')
  assert.equal(mockData.orders[0].itemLabel,'XLBL tee')
  assert.ok(mockData.orders.every(order => !order.itemLabel.includes('hoodie')))
  assert.equal(mockData.trophies.length,24)
  assert.equal(mockData.trophyAwards[lucia.uid].length,9)
})


test('Space review returns a private note to the submitter and their revision returns to review', () => {
  const world = {...mockData,people:[...mockData.people,spaceMaker]}
  const submission = mockData.spaceSubmissions.find(row => row.uid===spaceMaker.uid)!
  const review = administer(world,emptySocial(),admin,{kind:'review',id:submission.id,decision:'changes_requested',reason:'Clarify the requested item permission.'},'ask')
  assert.ok(review.ok)
  assert.deepEqual(returnedSubmissions(world,review.state,spaceMaker.uid),[{submission,note:'Clarify the requested item permission.'}])
  assert.deepEqual(returnedSubmissions(world,review.state,member.uid),[])
  const { name,link,picture,opensWith,endsAt,permissions,givePerPersonMax } = submission
  const revised = {name:name+' updated',link,picture,opensWith,endsAt,permissions,givePerPersonMax}
  assert.equal(submitSpace(world,review.state,admin,revised,'wrong-owner',submission.id).ok,false)
  const sent = submitSpace(world,review.state,spaceMaker,revised,'resubmit',submission.id)
  assert.ok(sent.ok)
  assert.equal(sent.data.ref,submission.id)
  assert.equal(sent.state.reviews[submission.id],undefined)
  assert.deepEqual(submissionsFor(world,sent.state).filter(row => row.id===submission.id).map(row => row.name),[revised.name])
})
