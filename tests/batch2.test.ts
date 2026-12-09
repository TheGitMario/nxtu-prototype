import assert from 'node:assert/strict'
import test from 'node:test'
import { mockData, publicVisitor, spaceMaker } from '../src/mock/mockData.ts'
import {
  canAccessCandidateArea, canAccessCommunityData, canCreateSpace, canFulfillVaultOrders,
  canIssueXCoins, canManageInviteCodes, canOperateExistingSpace,
} from '../src/services/permissions.ts'
import { administer, canReadPost, emptySocial, giveSpaceItem, inboxFor, visibleReplies } from '../src/services/socialState.ts'
import { searchDemo } from '../src/services/search.ts'
import { appPath, detailPath, postUrl, readRoute } from '../src/services/routes.ts'
import type { AccountAccess, Person } from '../src/types.ts'

const person = (id: string) => mockData.people.find(row => row.uid === `demo-${id}`)!
const [member, wizard, recruiter, admin, vault] = ['lucia', 'rafa', 'diego', 'ana', 'vault'].map(person)
const candidate: Person = { ...member, uid: 'candidate-1', accountType: 'candidate', grants: [] }
const world = { ...mockData, people: [...mockData.people, spaceMaker, candidate, publicVisitor] }

test('only Admin can issue X-Coins, with a receipt and ledger that identify the issuer, recipient and amount', () => {
  for (const viewer of [member, wizard, recruiter, vault, spaceMaker, candidate, publicVisitor, { ...admin, status: 'disabled' as const }]) {
    assert.equal(canIssueXCoins(viewer), false)
    assert.equal(administer(world, emptySocial(), viewer, { kind: 'adjust', uid: member.uid, itemId: 'xcoin', delta: 42, reason: 'Demo test' }, 'issue').ok, false)
  }
  assert.equal(canIssueXCoins(admin), true)
  const action = { kind: 'adjust', uid: member.uid, itemId: 'xcoin', delta: 42, reason: 'Demo test' } as const
  const issued = administer(world, emptySocial(), admin, action, 'issue')
  assert.equal(issued.ok, true)
  if (!issued.ok) return
  const line = issued.state.ledger.find(entry => entry.id === issued.data.ref)!
  assert.deepEqual([line.otherUid, line.uid, line.itemTypeId, line.delta, line.reason], [admin.uid, member.uid, 'xcoin', 42, 'Demo test'])
  assert.equal(issued.state.audit[0].target, line.id)
  assert.deepEqual(issued.state.audit[0].issuance, {
    actorUid: admin.uid, recipientUid: member.uid, amount: 42, reason: 'Demo test', requestId: 'issue', at: line.publishedAt,
  })
  assert.equal(administer(world, issued.state, admin, action, 'issue').state, issued.state)
  const spaces = world.spaces.map(space => ({ ...space, givePerPersonMax: 100 }))
  assert.equal(giveSpaceItem({ ...world, spaces }, emptySocial(), { viewer: member, spaceId: 'vault', item: 'xcoin', amount: 1, requestId: 'mint' }).ok, false)
})

test('Wizard, Recruiter, Candidate and Vault permissions stay within their scopes', () => {
  assert.equal(canAccessCandidateArea(wizard, candidate.uid), false)
  assert.equal(canOperateExistingSpace(wizard, 'vault'), true)
  assert.equal(canOperateExistingSpace(wizard, 'unassigned'), false)
  assert.equal(canCreateSpace(wizard), false)
  assert.equal(canCreateSpace(recruiter), false)
  assert.equal(canCreateSpace(admin), true)
  assert.equal(canManageInviteCodes(recruiter), true)
  assert.equal(canManageInviteCodes(wizard), false)
  assert.equal(canAccessCandidateArea(recruiter), false)
  assert.equal(canAccessCandidateArea(member), false)
  assert.equal(canAccessCandidateArea(candidate, candidate.uid), true)
  assert.equal(canAccessCandidateArea(candidate, 'another-candidate'), false)
  assert.equal(canAccessCommunityData(candidate), false)
  assert.equal(canFulfillVaultOrders(vault), true)
  assert.equal(canFulfillVaultOrders(recruiter), false)
})

test('Space Maker creates inside its own sandbox and cannot read community content or Candidate Areas', () => {
  const state = emptySocial(), post = world.posts[0]
  const combined: AccountAccess = { ...spaceMaker, grants: [...spaceMaker.grants, { kind: 'admin' }, { kind: 'recruiter' }] }
  assert.equal(canCreateSpace(spaceMaker), false)
  assert.equal(canCreateSpace(spaceMaker, { kind: 'sandbox', id: 'demo-sandbox' }), true)
  assert.equal(canCreateSpace(spaceMaker, { kind: 'sandbox', id: 'other' }), false)
  for (const viewer of [spaceMaker, combined, publicVisitor, candidate]) {
    assert.equal(canAccessCommunityData(viewer), false)
    assert.equal(canReadPost(world, state, post, viewer.uid), false)
    assert.deepEqual(visibleReplies(world, state, post, viewer), [])
    assert.deepEqual(inboxFor({ ...world, inbox: [{ ...mockData.inbox[0], uid: viewer.uid }] }, state, viewer), [])
    assert.deepEqual(searchDemo(world, world, state, viewer.uid, post.body, mockData.startingBalances[member.uid]), [])
  }
  assert.equal(canAccessCandidateArea(combined), false)
  assert.equal(canIssueXCoins(combined), false)
  assert.equal(canManageInviteCodes(spaceMaker), false)
})

test('root and Pages subpath resolve the same routes, including typed post, person and Space IDs', () => {
  const routes = {
    '/': { kind: 'entrance' }, '/feed': { kind: 'screen', screen: 'home' }, '/inbox': { kind: 'screen', screen: 'inbox' },
    '/spaces': { kind: 'screen', screen: 'hub' }, '/spaces/xforest': { kind: 'space', id: 'xforest' },
    '/calendar': { kind: 'screen', screen: 'calendar' }, '/people': { kind: 'people' },
    '/people/demo-rafa': { kind: 'profile', id: 'demo-rafa' }, '/p/p02': { kind: 'post', id: 'p02' },
    '/admin': { kind: 'screen', screen: 'admin' }, '/candidate': { kind: 'candidate' },
  }
  for (const base of ['/', '/nxtu-prototype/', '/preview/branch/']) {
    for (const [path, expected] of Object.entries(routes)) assert.deepEqual(readRoute(appPath(path, base), base), expected)
    assert.deepEqual(readRoute(appPath('/p/%zz', base), base), { kind: 'not-found' })
    assert.deepEqual(readRoute(appPath('/x/unknown', base), base), { kind: 'not-found' })
  }
  assert.deepEqual(readRoute('/nxtu-prototype-other/feed', '/nxtu-prototype/'), { kind: 'not-found' })
  assert.equal(detailPath('post', 'p#1'), '/p/p%231')
  assert.equal(postUrl('https://example.com', '/nxtu-prototype/', 'p02'), 'https://example.com/nxtu-prototype/p/p02')
  assert.equal(postUrl('http://localhost:5173', '/', 'p02'), 'http://localhost:5173/p/p02')
})
