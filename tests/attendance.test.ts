import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockData } from '../src/mock/mockData.ts'
import { attendanceCounts, isGoing, toggleAttendance, type Attendance } from '../src/services/attendance.ts'

test('event RSVP toggles for the active fictional persona and updates counts once without changing fixture data', () => {
  const before = structuredClone(mockData.upNext)
  const event = mockData.upNext[0]
  let state: Attendance = {}
  state = toggleAttendance(mockData.upNext, state, 'demo-lucia', event.id, false)
  assert.deepEqual(state['demo-lucia'][event.id], { addedToCalendar: false })
  assert.equal(attendanceCounts(mockData.upNext, state)[event.id], event.goingCount + 1)
  state = toggleAttendance(mockData.upNext, state, 'demo-lucia', event.id, false)
  assert.equal(state['demo-lucia'][event.id], undefined)
  assert.equal(attendanceCounts(mockData.upNext, state)[event.id], event.goingCount)
  assert.deepEqual(mockData.upNext, before)
})
test('persona RSVPs remain independent while shared counts include everyone; a fresh demo restores the seed', () => {
  const event = mockData.upNext[0]
  let state = toggleAttendance(mockData.upNext, {}, 'demo-lucia', event.id, false)
  state = toggleAttendance(mockData.upNext, state, 'demo-ana', event.id, false)
  state = toggleAttendance(mockData.upNext, state, 'demo-lucia', event.id, false)
  assert.equal(isGoing(event,state,'demo-ana'),false)
  assert.equal(state['demo-lucia'][event.id], undefined)
  assert.equal(attendanceCounts(mockData.upNext, state)[event.id], event.goingCount - 1)
  assert.equal(attendanceCounts(mockData.upNext, {})[event.id], event.goingCount)
})
test('calendar preference marks only a new RSVP as simulated; an unknown event cannot create a record', () => {
  const event = mockData.upNext[0]
  const state = toggleAttendance(mockData.upNext, {}, 'demo-lucia', event.id, true)
  assert.equal(state['demo-lucia'][event.id].addedToCalendar, true)
  assert.strictEqual(toggleAttendance(mockData.upNext, state, 'demo-lucia', 'missing', true), state)
  assert.deepEqual(mockData.defaultPreferences.allEventsToGoogle, false)
})
