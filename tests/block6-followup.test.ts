import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { changeGroup, canReadGroup, isClosed } from '../src/services/community.ts'
import { eventInvitations, peopleSuggestions } from '../src/services/block6Presentation.ts'
import { attendanceCounts, toggleAttendance } from '../src/services/attendance.ts'
import type { Group } from '../src/types.ts'
const viewer = mockData.people.find(p => p.uid === 'demo-lucia')!

test('Lisbon is a real nine-person fictional group; Member starts in exactly the two requested groups', () => {
 const mine = mockData.groups.filter(g => g.memberUids.includes(viewer.uid))
 assert.deepEqual(mine.map(g => g.id).sort(),['g-claude','g-lisbon'])
 const lisbon = mine.find(g => g.id === 'g-lisbon')!
 assert.equal(lisbon.name,'Lisbon Outpost 2027');assert.equal(lisbon.badge,'LX')
 assert.equal(lisbon.access,'invite_only');assert.equal(lisbon.lifetime,'until_date')
 assert.equal(lisbon.endsAt,'2027-03-31T23:59:00Z');assert.equal(lisbon.managerUid,'demo-ana')
 assert.equal(new Set(lisbon.memberUids).size,9);assert.equal(isClosed(lisbon),false)
 assert.ok(lisbon.memberUids.every(uid => mockData.people.some(p => p.uid === uid)))
 assert.equal(mockData.people.length,28);assert.equal(mockData.startingBalances[viewer.uid].xcoin,1550)
 const outsider = mockData.people.find(p => !lisbon.memberUids.includes(p.uid) && !p.grants.some(grant => grant.kind === 'admin'))!
 assert.equal(canReadGroup(lisbon,outsider),false);assert.equal(typeof changeGroup(mockData.people,lisbon,outsider.uid,'join'),'string')
})
test('X-Chuteiras and Pixel Art remain discoverable and joinable without replacing their other members', () => {
 for (const id of ['g-football','g-pixel']) {
  const group = mockData.groups.find(g => g.id === id)!, before = structuredClone(group)
  assert.equal(group.access,'open');assert.equal(group.memberUids.includes(viewer.uid),false)
  const joined = changeGroup(mockData.people,group,viewer.uid,'join') as Group
  assert.deepEqual(joined.memberUids,[...group.memberUids,viewer.uid])
  assert.deepEqual((changeGroup(mockData.people,joined,viewer.uid,'leave') as Group).memberUids,group.memberUids)
  assert.deepEqual(group,before)
 }
})
test('explicit KO and DI event invitations survive the membership change, keep RSVP counts real, and never reveal a private group', () => {
 const before = structuredClone(mockData.groups), done:string[] = []
 const rows = eventInvitations(mockData.upNext,mockData.groups,viewer,{},done,'UTC')
 assert.deepEqual(rows.map(r => r.eventId).sort(),['e3','e4'])
 assert.deepEqual(rows.map(r => r.actorUids[0]).sort(),['demo-diego','demo-kwame'])
 assert.ok(rows.every(r => r.needsAction));assert.ok(!rows.some(r => r.eventId === 'e5'))
 const event = mockData.upNext.find(e => e.id === 'e4')!, counts = attendanceCounts(mockData.upNext,{})
 const attendance = toggleAttendance(mockData.upNext,{},viewer.uid,event.id,false)
 assert.equal(attendanceCounts(mockData.upNext,attendance)[event.id],counts[event.id]+1)
 const resolved = eventInvitations(mockData.upNext,mockData.groups,viewer,{[event.id]:true},[`invite-${event.id}-${viewer.uid}`],'UTC')
 assert.equal(resolved.find(r => r.eventId === event.id)!.needsAction,false)
 const privateInvite = {...event,id:'private',groupId:'g-bookclub',invitedUids:[viewer.uid]}
 assert.equal(eventInvitations([privateInvite],mockData.groups,viewer,{},[],'UTC').length,0)
 const muted = mockData.groups.map(g => g.id === 'g-football' ? {...g,mutedUids:[viewer.uid]} : g)
 assert.ok(!eventInvitations(mockData.upNext,muted,viewer,{},[],'UTC').some(r => r.eventId === event.id))
 assert.deepEqual(mockData.groups,before)
})
test('Also try uses actual searchable skills without repeating the active query or changing profiles', () => {
 const before = structuredClone(mockData.profiles), ids = mockData.profiles.filter(p => p.house.toLowerCase().includes('tachyon')).map(p => p.uid)
 const suggestions = peopleSuggestions(mockData.profiles,ids,'tachyon')
 assert.equal(suggestions.length,3);assert.equal(new Set(suggestions).size,3)
 assert.ok(suggestions.every(t => mockData.profiles.some(p => p.helpsWith.includes(t))))
 assert.ok(!peopleSuggestions(mockData.profiles,ids,'mentoring').some(t => t.toLowerCase().includes('mentoring')))
 assert.deepEqual(mockData.profiles,before)
})
