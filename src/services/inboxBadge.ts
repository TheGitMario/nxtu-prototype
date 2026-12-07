import type { InboxItem } from '../types.ts'
/** Count unread conversations needing a response; several replies to one post count once. */
export function inboxAttentionCount(rows: readonly InboxItem[], read: readonly string[]): number {
 const seen = new Set(read)
 return new Set(rows.filter(row=>row.needsAction&&!seen.has(row.id)).map(row=>row.eventId?`event:${row.eventId}`:row.postId?`post:${row.postId}`:`notification:${row.id}`)).size
}
