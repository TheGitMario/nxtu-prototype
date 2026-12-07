import test from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { attendanceCounts, isGoing, toggleAttendance, toggleCalendar } from '../src/services/attendance.ts'

test('simulated calendar delivery can be undone without canceling an RSVP or changing counts or fixtures', () => {
  const event = mockData.upNext[0], before = structuredClone(mockData.upNext)
  const rsvp = toggleAttendance(mockData.upNext, {}, 'demo-lucia', event.id, false)
  const added = toggleCalendar(mockData.upNext, rsvp, 'demo-lucia', event.id)
  const removed = toggleCalendar(mockData.upNext, added, 'demo-lucia', event.id)
  assert.equal(added['demo-lucia'][event.id].addedToCalendar, true)
  assert.equal(removed['demo-lucia'][event.id].addedToCalendar, false)
  assert.equal(isGoing(event, removed, 'demo-lucia'), true)
  assert.deepEqual(attendanceCounts(mockData.upNext, removed), attendanceCounts(mockData.upNext, rsvp))
  assert.equal(rsvp['demo-lucia'][event.id].addedToCalendar, false)
  assert.deepEqual(mockData.upNext, before)
  assert.strictEqual(toggleCalendar(mockData.upNext, removed, 'demo-lucia', 'missing'), removed)
})

test('calendar undo respects seeded RSVP and persona isolation, including automatic calendar delivery', () => {
  const event = mockData.upNext[0], seededUid = event.attendeeUids![0]
  const added = toggleCalendar(mockData.upNext, {}, seededUid, event.id)
  const removed = toggleCalendar(mockData.upNext, added, seededUid, event.id)
  assert.equal(isGoing(event, removed, seededUid), true)
  const auto = toggleAttendance(mockData.upNext, removed, 'demo-lucia', event.id, true)
  const undone = toggleCalendar(mockData.upNext, auto, 'demo-lucia', event.id)
  assert.equal(undone['demo-lucia'][event.id].addedToCalendar, false)
  assert.equal(undone[seededUid][event.id].addedToCalendar, false)
  const canceled = toggleAttendance(mockData.upNext, undone, 'demo-lucia', event.id, true)
  assert.equal(isGoing(event, canceled, 'demo-lucia'), false)
  assert.equal(isGoing(event, toggleAttendance(mockData.upNext, canceled, 'demo-lucia', event.id, true), 'demo-lucia'), true)
})
