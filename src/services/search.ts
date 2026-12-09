import type { DemoData } from '../mock/mockData.ts'
import { canAccessCommunityData } from './permissions.ts'
import { canSeeEvent } from './community.ts'
import type { Balance } from '../types.ts'
import { allPosts, canSeePost, type SocialState, type SocialWorld } from './socialState.ts'

export type SearchKind = 'All' | 'People' | 'Groups' | 'Posts' | 'Spaces' | 'Events'
export const searchKinds: SearchKind[] = ['All', 'People', 'Groups', 'Posts', 'Spaces', 'Events']
export interface SearchResult { id: string; kind: Exclude<SearchKind, 'All'>; title: string; detail: string }
export const searchKey = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export const matches = (query: string, fields: string[]) => searchKey(query).split(/\s+/).filter(Boolean).every(term => fields.some(field => searchKey(field).includes(term)))
export const publicPostText = (text: string, data: DemoData) => text.replace(/@\{([^}]+)\}/g, (_, uid: string) => data.people.find(person => person.uid === uid)?.displayName ?? 'someone')

/** Only public searchable fields. Never replies, private details, votes, ledger or scheduled drafts. */
export function searchDemo(data: DemoData, world: SocialWorld, state: SocialState, uid: string, query: string, held: Balance): SearchResult[] {
  if (!canAccessCommunityData(data.people.find(person => person.uid === uid))) return []
  const results: SearchResult[] = []
  for (const person of data.people) {
    const profile = data.profiles.find(item => item.uid === person.uid)
    if (profile && matches(query, [person.displayName, profile.roleTitle, profile.city, profile.clientName ?? '', profile.timeZone, profile.house, ...profile.helpsWith, ...profile.into])) results.push({ id: person.uid, kind: 'People', title: person.displayName, detail: profile.roleTitle + (profile.clientName ? ' @ ' + profile.clientName : '') })
  }
  // Invite-only groups expose their public description, never their membership or content.
  for (const group of data.groups) if (matches(query, [group.name, group.about, ...(group.tags ?? [])])) results.push({ id: group.id, kind: 'Groups', title: group.name, detail: group.about })
  if (query.trim()) {
    for (const post of allPosts(world, state).filter(post => canSeePost(world, post, uid)).sort((a,b) => b.publishedAt.localeCompare(a.publishedAt))) {
      const locked = !!post.lock && held[post.lock.itemTypeId] < post.lock.amount
      // A locked body's words must not reveal a match or a preview until the viewer holds enough.
      if (locked) continue
      const title = publicPostText(post.body || post.auto?.headline || post.gif?.title || 'Photo post', data)
      const author = data.people.find(person => person.uid === post.authorUid)?.displayName ?? 'NXTU'
      if (matches(query, [title, post.auto?.detail ?? '', post.challenge?.template ?? '', ...(post.poll?.options.map(option => option.label) ?? []), author, post.type])) results.push({ id: post.id, kind: 'Posts', title, detail: `${author} · ${post.type}` })
    }
    for (const space of data.spaces) if (matches(query, [space.name, 'Space page'])) results.push({ id: space.id, kind: 'Spaces', title: space.name, detail: 'Space · prototype preview' })
    for (const event of data.upNext.filter(e => { const person = data.people.find(p => p.uid === uid); return person && canSeeEvent(e, data.groups, person) })) if (matches(query, [event.title, event.kind])) results.push({ id: event.id, kind: 'Events', title: event.title, detail: event.startsAt })
  }
  return results
}
export function rememberSearch(recent: string[], query: string): string[] {
  const value = query.trim().slice(0, 120)
  return value ? [value, ...recent.filter(item => searchKey(item) !== searchKey(value))].slice(0, 5) : recent
}
