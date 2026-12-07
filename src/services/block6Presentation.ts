import type { CalendarEvent, Group, InboxItem, Person, Profile } from '../types.ts'
import { canSeeEvent, eventLocal, isClosed } from './community.ts'
import { DEMO_NOW } from './feedLogic.ts'
import { searchKey } from './search.ts'

/** Direct event invitations survive leaving an open group; they never grant private group access. */
export function eventInvitations(events: readonly CalendarEvent[], groups: readonly Group[], viewer: Person, going: Record<string, boolean>, done: string[], zone: string): InboxItem[] {
  return events.flatMap(event => {
    const group = groups.find(g => g.id === event.groupId), id = `invite-${event.id}-${viewer.uid}`
    if (event.kind !== 'group' || !group || !canSeeEvent(event, groups, viewer) || isClosed(group) || group.mutedUids?.includes(viewer.uid) || group.managerUid === viewer.uid || (!group.memberUids.includes(viewer.uid) && !event.invitedUids?.includes(viewer.uid)) || (going[event.id] && !done.includes(id))) return []
    const title = event.title.startsWith(`${group.name}: `) ? event.title.slice(group.name.length + 2) : event.title
    return [{ id, uid: viewer.uid, kind: 'event', eventId: event.id, actorUids: [group.managerUid], text: `in ${group.name}: ${title} · ${eventLocal(event.startsAt, zone)} your time.`, publishedAt: new Date(DEMO_NOW).toISOString(), needsAction: !done.includes(id) }]
  })
}

/** Suggestions are real searchable skills, ordered by relevance to the current result set. */
export function peopleSuggestions(profiles: readonly Profile[], resultIds: string[], query: string): string[] {
  const candidates = [...profiles.filter(p => resultIds.includes(p.uid)), ...profiles].flatMap(p => p.helpsWith)
  const seen = new Set<string>(), terms = searchKey(query).split(/\s+/).filter(Boolean)
  return candidates.filter(value => {
    const key = searchKey(value)
    if (seen.has(key) || terms.some(term => key.includes(term))) return false
    seen.add(key); return true
  }).slice(0,3)
}
