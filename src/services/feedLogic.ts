import type { Balance, Group, ItemTypeId, Post, PostFilter } from '../types.ts'
import { canOpenLockedPost } from './dataService.ts'

// Fixed demo clock so the seed always reads the same ("You're all caught up" after 3 days).
export const DEMO_NOW = Date.parse('2026-12-03T13:45:00Z')
export const CAUGHT_UP_DAYS = 3
const DAY = 86_400_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const POST_FILTERS: PostFilter[] = ['All', 'Challenges', 'Prompts', 'Thanks', 'Groups', 'Questions']
export const FIXED_REACTIONS = ['high_five', 'heart', 'check'] as const
export const QUICK_EMOJI = ['🔥', '😂', '🎉', '👀', '🚀', '☕', '🙏', '💯']

export const firstName = (name: string): string => name.split(' ')[0]
export const initials = (name: string): string => name.split(' ').map(part => part[0]).join('')

/** Home shows posts to Everyone plus posts from groups the viewer belongs to, minus hidden ones. Newest first, always. */
export function visiblePosts(posts: readonly Post[], groups: readonly Group[], uid: string, hidden: readonly string[] = []): Post[] {
  const mine = new Set(groups.filter(group => group.memberUids.includes(uid) && !group.mutedUids?.includes(uid)).map(group => group.id))
  return posts
    .filter(post => (post.groupId === null || mine.has(post.groupId)) && !hidden.includes(post.id) && !groups.some(g => g.removedPostIds?.includes(post.id)))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

export function applyFilter(posts: readonly Post[], filter: PostFilter): Post[] {
  switch (filter) {
    case 'Challenges': return posts.filter(post => post.type === 'challenge')
    case 'Prompts':
    case 'Polls': // Legacy alias retained for existing callers.
      return posts.filter(post => post.type === 'poll')
    case 'Thanks': return posts.filter(post => post.type === 'thanks')
    case 'Groups': return posts.filter(post => post.groupId !== null)
    case 'Questions': return posts.filter(post => post.question === true)
    default: return [...posts]
  }
}

/** Reveal queued posts near the top, or offer a jump when their insertion point is above the viewport. */
export function incomingPostAction(unseenCount: number, scrollTop: number, postsAboveViewport: boolean): 'none' | 'reveal' | 'show-pill' {
  if (unseenCount === 0) return 'none'
  if (scrollTop <= 120) return 'reveal'
  return scrollTop > 240 && postsAboveViewport ? 'show-pill' : 'none'
}

/** Splits an already sorted feed at the "caught up" line: the last 3 days, then older posts. */
export function splitCaughtUp(posts: readonly Post[], now = DEMO_NOW): { fresh: Post[]; older: Post[] } {
  const cutoff = now - CAUGHT_UP_DAYS * DAY
  return { fresh: posts.filter(post => Date.parse(post.publishedAt) >= cutoff), older: posts.filter(post => Date.parse(post.publishedAt) < cutoff) }
}

/** How much of an item the viewer holds. The tester's candy cane count replaces the starting balance. */
export function heldAmount(balance: Balance, canes: number, itemTypeId: ItemTypeId): number {
  return itemTypeId === 'candy_cane' ? canes : (balance[itemTypeId] ?? 0)
}

/** Holding enough opens a locked post. Nothing is spent or deducted (D11). */
export function lockState(lock: { itemTypeId: ItemTypeId; amount: number }, balance: Balance, canes: number): { open: boolean; held: number; needed: number } {
  const held = heldAmount(balance, canes, lock.itemTypeId)
  return { open: canOpenLockedPost(held, lock.amount), held, needed: lock.amount }
}

/** Counts in the seed include the viewer's starting reactions; swap those for their current ones. */
export function reactionCount(post: Pick<Post, 'reactionCounts'>, key: string, seedMine: readonly string[], mine: readonly string[]): number {
  const others = Math.max(0, (post.reactionCounts[key] ?? 0) - (seedMine.includes(key) ? 1 : 0))
  return others + (mine.includes(key) ? 1 : 0)
}
export type ReactionSelections = Record<string, Record<string, string[]>>
export function sharedReactionCounts(item: Pick<Post,'id'|'reactionCounts'>, seed: ReactionSelections, changes: ReactionSelections) {
  const reactionCounts = {...item.reactionCounts}
  for (const [uid, selections] of Object.entries(changes)) {
    const current = selections[item.id]
    if (!current) continue
    const original = seed[uid]?.[item.id] ?? []
    for (const key of new Set([...original, ...current])) {
      reactionCounts[key] = reactionCount({reactionCounts}, key, original, current)
    }
  }
  return reactionCounts
}

export const toggleKey = (list: readonly string[], key: string): string[] => list.includes(key) ? list.filter(item => item !== key) : [...list, key]

/** Fixed reactions always show. Any other emoji shows once someone (or you) used it. */
export function extraReactionKeys(post: Pick<Post, 'reactionCounts'>, seedMine: readonly string[], mine: readonly string[]): string[] {
  const keys = new Set([...Object.keys(post.reactionCounts), ...mine])
  return [...keys].filter(key => !(FIXED_REACTIONS as readonly string[]).includes(key) && reactionCount(post, key, seedMine, mine) > 0)
}

/** Poll results are percentages only. Votes stay anonymous. */
export function pollPercentages(options: readonly { votes: number }[], vote: number | null | readonly number[]): number[] {
  const counts = options.map(option => option.votes)
  for (const index of (typeof vote === 'number' ? [vote] : vote ?? [])) if (index in counts) counts[index]++
  const total = counts.reduce((sum, count) => sum + count, 0)
  return counts.map(count => total === 0 ? 0 : Math.round((count / total) * 100))
}

export type PollVotes = Record<string, Record<string, number>>
export function pollOpen(poll: NonNullable<Post['poll']>, now = DEMO_NOW) {
  return !poll.endsAt || Date.parse(poll.endsAt) > now
}
export function castPollVote(previous: PollVotes, post: Post, uid: string, option: number, now = DEMO_NOW): PollVotes {
  if (!post.poll || !pollOpen(post.poll, now) || !Number.isInteger(option) || !post.poll.options[option]) return previous
  return {...previous, [uid]: {...previous[uid], [post.id]: option}}
}

export function relativeTime(iso: string, now = DEMO_NOW): string {
  const diff = now - Date.parse(iso)
  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`
  if (diff < DAY) return `${Math.floor(diff / 3_600_000)}h`
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d`
  const date = new Date(iso)
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
}
export function formatUtc(iso: string): string {
  const date = new Date(iso)
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()} · ${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')} UTC`
}
export function formatDay(iso: string): string {
  const date = new Date(iso)
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
}

/** Mentions are stored as @{uid} and shown as names. */
export function splitMentions(text: string): { text: string; uid?: string }[] {
  const parts: { text: string; uid?: string }[] = []
  let last = 0
  for (const match of text.matchAll(/@\{(demo-[a-z]+)\}/g)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) })
    parts.push({ text: match[0], uid: match[1] })
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

/** Names and remaining count for the Thanks heading. */
export function thanksContributors(authorFirst: string, joinerFirsts: readonly string[], joinCount: number, viewerJoined: boolean) {
  const names = [authorFirst, ...(viewerJoined ? ['you'] : joinerFirsts.slice(0, 1))]
  const others = joinCount + 1 - names.length
  return {
    named: names.join(others > 0 ? ', ' : ' and '),
    remaining: others > 0 ? ` and ${others} other${others === 1 ? '' : 's'}` : '',
  }
}

/** "Rafa, Kwame and 3 others thanked Nadia" (or "you" once the viewer joined). */
export function thanksSummary(authorFirst: string, recipientFirst: string, joinerFirsts: readonly string[], joinCount: number, viewerJoined: boolean): string {
  const { named, remaining } = thanksContributors(authorFirst, joinerFirsts, joinCount, viewerJoined)
  return `${named}${remaining} thanked ${recipientFirst}`
}

/** "1 candy cane", "5 candy canes", "20 X-Coins": item names are stored plural and capitalised. */
export function itemAmount(amount: number, name: string | undefined): string {
  const plural = name ?? 'items', base = /^X-/.test(plural) ? plural : plural.charAt(0).toLowerCase() + plural.slice(1)
  return `${amount.toLocaleString('en-US')} ${amount === 1 ? base.replace(/s$/, '') : base}`
}
