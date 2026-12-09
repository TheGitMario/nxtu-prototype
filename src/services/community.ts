import { canAccessCommunityData, isAdministrator } from './permissions.ts'
import type { CalendarEvent, Group, Person } from '../types.ts'
import { validEventImage } from './eventPresentation.ts'
import { DEMO_NOW } from './feedLogic.ts'
export interface CommunityState { groups: Record<string, Group>; events: CalendarEvent[] }
export const emptyCommunity = (): CommunityState => ({ groups: {}, events: [] })
export const isClosed = (group: Group, now = DEMO_NOW) => group.status === 'closed' || (group.lifetime === 'until_date' && !!group.endsAt && Date.parse(group.endsAt) <= now)
export const memberAccount = (people: readonly Person[], uid: string) => people.find(p => p.uid === uid && canAccessCommunityData(p))
export const manages = (group: Group, person: Person) => isAdministrator(person) || [group.managerUid, ...(group.managerUids ?? [])].includes(person.uid)
export const canReadGroup = (group: Group, person: Person) => !!memberAccount([person],person.uid) && (group.access === 'open' || group.memberUids.includes(person.uid) || isAdministrator(person))
export const liveGroups = (seed: Group[], state: CommunityState) => [...seed.map(g => state.groups[g.id] ?? g), ...Object.values(state.groups).filter(g => !seed.some(s => s.id === g.id))].filter(g => !g.removed).map(g => isClosed(g) ? { ...g, status: 'closed' as const, closedHow: g.closedHow ?? 'date' as const } : g)
export type GroupAction = 'join' | 'leave' | 'mute' | 'read' | 'invite' | 'manager' | 'close' | 'goal' | 'remove_post' | 'remove'
export function changeGroup(people: readonly Person[], group: Group, uid: string, action: GroupAction, target?: string): Group | string {
  const person = memberAccount(people, uid)
  if (!person) return 'This account cannot use groups.'
  const member = group.memberUids.includes(uid)
  if (action === 'read') return { ...group, hasNewFor: group.hasNewFor.filter(id => id !== uid) }
  if (action === 'remove') return isAdministrator(person) ? { ...group, removed:true, status:'closed' } : 'Only admins can remove a group.'
  if (isClosed(group)) return 'This group is closed and read only.'
  if (action === 'join') {
    if (member) return group
    if (group.access === 'invite_only' && !group.invitedUids?.includes(uid)) return 'Only invited people can join this group.'
    return { ...group, memberUids: [...group.memberUids, uid], invitedUids: group.invitedUids?.filter(id => id !== uid) }
  }
  if (action === 'leave' || action === 'mute') {
    if (!member) return 'Join this group first.'
    if (action === 'leave' && group.managerUid === uid) return 'Add another manager and transfer the lead before leaving.'
    return action === 'leave' ? { ...group, memberUids: group.memberUids.filter(id => id !== uid), managerUids: group.managerUids?.filter(id => id !== uid), mutedUids: group.mutedUids?.filter(id => id !== uid) } : { ...group, mutedUids: group.mutedUids?.includes(uid) ? group.mutedUids.filter(id => id !== uid) : [...(group.mutedUids ?? []), uid] }
  }
  if (!manages(group, person)) return 'Only managers and admins can do that.'
  if (action === 'close' || action === 'goal') {
    if (action === 'goal' && group.lifetime !== 'until_goal') return 'This group does not have a goal.'
    return { ...group, status: 'closed', closedHow: action === 'goal' ? 'goal' : 'manual' }
  }
  if (action === 'remove_post') return target ? { ...group, removedPostIds: [...(group.removedPostIds ?? []), target] } : 'Choose a post.'
  if (!target || !memberAccount(people, target)) return 'Choose a fictional member.'
  if (action === 'invite') return { ...group, invitedUids: [...new Set([...(group.invitedUids ?? []), target])] }
  if (!group.memberUids.includes(target)) return 'Managers must already be members.'
  // Transfer the lead so the creator can leave after appointing a successor.
  return { ...group, managerUid: target, managerUids: [...new Set([group.managerUid, ...(group.managerUids ?? []), target])] }
}
export type GroupDraft = Pick<Group, 'name' | 'about' | 'access' | 'lifetime'> & { tags: string[]; goal: string; endsAt: string | null; picture: string }
export function saveGroup(people: readonly Person[], uid: string, draft: GroupDraft, id: string, existing?: Group): Group | string {
  const person = memberAccount(people, uid)
  if (!person || (existing && (!manages(existing, person) || isClosed(existing)))) return 'Only an authorized manager can edit this group.'
  if (!draft.name.trim() || draft.name.trim().length > 80 || !draft.about.trim() || draft.about.length > 1000 || draft.tags.length > 3 || draft.tags.some(t => t.length > 40) || !['open','invite_only'].includes(draft.access) || !['forever','until_date','until_goal'].includes(draft.lifetime)) return 'Add a name, an about line and up to three short tags.'
  if (draft.lifetime === 'until_goal' && !draft.goal.trim()) return 'Describe the goal.'
  if (draft.lifetime === 'until_date' && (!draft.endsAt || !Number.isFinite(Date.parse(draft.endsAt)) || Date.parse(draft.endsAt) <= DEMO_NOW)) return 'Choose an end date after the demo clock.'
  if (draft.picture && !/^https:\/\/[^/]+\.example(\/|$)/.test(draft.picture)) return 'Use a fictional HTTPS .example picture link.'
  return { ...(existing ?? { id, memberUids: [uid], managerUid: uid, hasNewFor: [], status: 'open' }), ...draft, name: draft.name.trim(), about: draft.about.trim(), tags: [...new Set(draft.tags.map(t => t.trim()).filter(Boolean))] }
}
export const canSeeEvent = (event: CalendarEvent, groups: readonly Group[], person: Person) => !!memberAccount([person], person.uid) && (event.kind === 'official' || !!groups.find(g => g.id === event.groupId && canReadGroup(g, person)))
export type EventDraft = Omit<CalendarEvent, 'id' | 'goingCount' | 'attendeeUids'>
export function createEvent(people: readonly Person[], groups: readonly Group[], uid: string, draft: EventDraft, id: string): CalendarEvent | string {
  const person = memberAccount(people, uid), group = groups.find(g => g.id === draft.groupId)
  if (!person || (draft.kind === 'official' ? !isAdministrator(person) : draft.kind !== 'group' || !group || !manages(group, person) || isClosed(group))) return 'Only admins add official events; managers add events to their open groups.'
  if (!draft.title.trim() || draft.title.length > 120 || !draft.about?.trim() || draft.about.length > 2000 || !Number.isFinite(Date.parse(draft.startsAt)) || Date.parse(draft.startsAt) <= DEMO_NOW || !draft.endsAt || Date.parse(draft.endsAt) <= Date.parse(draft.startsAt) || !Number.isFinite(Date.parse(draft.endsAt))) return 'Add a title, about and valid future start and end times.'
  if (!draft.link || !/^https:\/\/[^/]+\.example(\/|$)/.test(draft.link) || !validEventImage(draft.image ?? '')) return 'Use fictional HTTPS .example links only.'
  return { ...draft, id, title: draft.title.trim(), groupId: draft.kind === 'official' ? null : draft.groupId, goingCount: 0, attendeeUids: [], lastEditedByUid: uid }
}
export function eventAnnouncement(people:readonly Person[],groups:readonly Group[],uid:string,event:CalendarEvent,destination:string):string|null {
 const person=memberAccount(people,uid),group=groups.find(g=>g.id===destination)
 if(!person)return 'This account cannot post announcements.'
 if(event.kind==='group'&&destination!==event.groupId)return 'Group event announcements stay inside their group.'
 if(destination&&(!group||isClosed(group)||(!group.memberUids.includes(uid)&&!isAdministrator(person))))return 'Choose an accessible open group.'
 return null
}
export const eventLocal = (iso: string, zone: string, full = false) => new Intl.DateTimeFormat('en', { timeZone: zone, ...(full ? { dateStyle: 'full', timeStyle: 'short' } : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }).format(new Date(iso))
export const localDay = (iso: string, zone: string) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
export const eventLinkVisible = (event: CalendarEvent, now = DEMO_NOW) => now >= Date.parse(event.startsAt) - 600_000 && now < Date.parse(event.endsAt ?? event.startsAt)
