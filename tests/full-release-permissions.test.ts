import assert from 'node:assert/strict'
import test from 'node:test'
import { demoCandidate, mockData, publicVisitor, spaceMaker } from '../src/mock/mockData.ts'
import {
  canAccessCommunityData, canAddEvent, canGrantAchievement, canManageClients, canManageRecruiting,
  canReadItems, canReferSomeone, canSeeCoinValue, canSeeNewcomer, canSwitchHouse,
  canViewCandidatePages, privateDetailsAccess,
} from '../src/services/permissions.ts'

const roles = ['lucia', 'rafa', 'ana', 'diego', 'vault'].map(id =>
  mockData.people.find(person => person.uid === 'demo-' + id)!)
const [member, wizard, admin] = roles
const accounts = [...roles, demoCandidate]

test('Full Release member, Wizard, Admin, Recruiter, Vault and Candidate permissions', () => {
  assert.deepEqual(accounts.map(canAccessCommunityData), [true, true, true, true, true, false])
  assert.deepEqual(accounts.map(canReferSomeone), [true, true, true, true, true, false])
  assert.deepEqual(accounts.map(canManageRecruiting), [false, false, true, true, false, false])
  assert.deepEqual(accounts.map(person => privateDetailsAccess(person, member.uid)),
    ['owner', 'staff', 'staff', 'none', 'fulfilment', 'none'])
  assert.deepEqual(accounts.map(person => canReadItems(person, member.uid)), [true, false, true, false, false, false])
  assert.deepEqual(accounts.map(person => canReadItems(person, person.uid)), [true, true, true, true, true, false])
  for (const ability of [canManageClients, canAddEvent, canGrantAchievement, canSwitchHouse]) {
    assert.deepEqual(accounts.map(ability), [false, false, true, false, false, false])
  }
  assert.deepEqual(accounts.map(person => canSeeNewcomer(person, wizard.uid)), [false, true, true, false, false, false])
  assert.equal(canSeeNewcomer(wizard, member.uid), false)
  assert.equal(canSeeCoinValue(admin), true)
  assert.equal(canSeeCoinValue({ ...admin, grants: [{ kind: 'admin' }] }), false)
  for (const rejected of [publicVisitor, spaceMaker, { ...admin, status: 'disabled' } as const]) {
    assert.equal(privateDetailsAccess(rejected, member.uid), 'none')
    assert.equal(canReadItems(rejected, member.uid), false)
    assert.equal(canManageRecruiting(rejected), false)
  }
})

test('Candidate pages require the same candidate and live access', () => {
  const record = { uid: demoCandidate.uid, endsAt: '2027-01-07T12:00:00Z' }
  const now = Date.parse(record.endsAt) - 1
  assert.equal(canViewCandidatePages(demoCandidate, record, now), true)
  assert.equal(canViewCandidatePages(demoCandidate, record, now + 1), false)
  assert.equal(canViewCandidatePages(demoCandidate, { ...record, ended: true }, now), false)
  assert.equal(canViewCandidatePages(demoCandidate, { ...record, uid: 'another-candidate' }, now), false)
  for (const account of roles) assert.equal(canViewCandidatePages(account, record, now), false)
})
