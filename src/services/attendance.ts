import type { CalendarEvent } from '../types.ts'
export interface EventRsvp { addedToCalendar: boolean; going?: boolean }
export type Attendance = Record<string, Record<string, EventRsvp>>
export const isGoing = (event: CalendarEvent, state: Attendance, uid: string) => state[uid]?.[event.id]?.going ?? (state[uid]?.[event.id] ? true : !!event.attendeeUids?.includes(uid))
export function toggleAttendance(events: readonly CalendarEvent[], state: Attendance, uid: string, eventId: string, allEventsToGoogle: boolean): Attendance {
  const event = events.find(event => event.id === eventId)
  if (!event) return state
  const mine = { ...state[uid] }
  if (isGoing(event, state, uid)) { if (event.attendeeUids?.includes(uid) || mine[eventId]?.addedToCalendar) mine[eventId] = { going: false, addedToCalendar: mine[eventId]?.addedToCalendar ?? false }; else delete mine[eventId] }
  else mine[eventId] = { addedToCalendar: allEventsToGoogle || mine[eventId]?.addedToCalendar || false }
  return { ...state, [uid]: mine }
}
export const attendanceCounts = (events: readonly CalendarEvent[], state: Attendance): Record<string, number> => Object.fromEntries(events.map(event => [event.id, event.goingCount + Object.entries(state).reduce((sum, [uid]) => sum + Number(isGoing(event, state, uid)) - Number(!!event.attendeeUids?.includes(uid)), 0)]))

/** Calendar delivery is simulated and independent of RSVP and attendee counts. */
export function toggleCalendar(events: readonly CalendarEvent[], state: Attendance, uid: string, eventId: string): Attendance {
  const event = events.find(event => event.id === eventId)
  if (!event) return state
  return { ...state, [uid]: { ...state[uid], [eventId]: { going: isGoing(event, state, uid), addedToCalendar: !state[uid]?.[eventId]?.addedToCalendar } } }
}
