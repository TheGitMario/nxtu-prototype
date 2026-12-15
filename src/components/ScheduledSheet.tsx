import { useRef, useState } from 'react'
import type { Person } from '../types.ts'
import { formatUtc } from '../services/feedLogic.ts'
import type { ActionError, ScheduledPost } from '../services/socialState.ts'
import Body from './Body.tsx'
import Sheet from './Sheet.tsx'

interface ScheduledSheetProps {
  /** Reschedule is editing: it opens the post in the composer with its time. */
  onEdit(postId:string):void
  /** Cancel takes it off the schedule and opens it in the composer. */
  onCancel(postId:string):ActionError|null
  items: ScheduledPost[]; people: Person[]; returnFocus: HTMLElement | null; onClose(): void
  onPostNow(postId: string, requestId: string): ActionError | null
}
const newRequestId = () => `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** Scheduled posts. No Drafts list: the composer keeps unsent text, and a cancelled post goes back into it. */
export default function ScheduledSheet({ onEdit, onCancel, items, people, returnFocus, onClose, onPostNow }: ScheduledSheetProps) {
  const keys = useRef<Record<string, string>>({})
  const [error, setError] = useState('')
  const [cancelling,setCancelling]=useState<string|null>(null)
  const act = (run: () => ActionError | null) => { const failure = run(); setError(failure ? failure.message : ''); return !failure }
  return <Sheet title="Scheduled." onClose={onClose} returnFocus={returnFocus}>
    <p className="text-[13px] text-muted">Only you see these until they go out.</p>
    {items.length === 0 && <p className="mt-3 border border-dashed border-line p-4 text-sm text-muted">Nothing is waiting. Use the clock beside Post to schedule one.</p>}
    <ul className="mt-3 flex flex-col gap-3">
      {items.map(({ post, scheduledFor }) => <li key={post.id} data-unpublished={post.id} className="scheduled-card border border-line bg-card p-4">
        <p className="font-label text-[10px] uppercase tracking-wider text-muted">{post.type === 'plain' ? 'Post' : post.type} · {formatUtc(scheduledFor)}</p>
        <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm"><Body text={post.body === '' ? 'Photos only' : post.body} people={people} /></p>
        {post.photos>0 && <p className="mt-2 text-xs text-muted">{post.photos} attached {post.photos===1?'photo':'photos'}</p>}
        <div className="scheduled-actions mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={()=>onEdit(post.id)} className="sched-btn sched-primary">Reschedule</button>
          <button type="button" onClick={() => act(() => onPostNow(post.id, keys.current[post.id] ??= newRequestId()))} className="sched-btn sched-secondary">Post now</button>
          <button type="button" onClick={()=>setCancelling(post.id)} className="sched-btn sched-secondary sched-red-text">Cancel</button>
        </div>
        {cancelling===post.id&&<div className="mt-3 border-t border-line pt-3" role="group" aria-label="Confirm cancel"><p className="text-sm font-semibold">Cancel this scheduled post?</p><p className="mt-1 text-[13px] text-muted">It won’t go out. It opens in the composer, so you can post it now or schedule it again.</p><div className="scheduled-actions mt-2 flex gap-3"><button type="button" className="sched-btn sched-danger" onClick={()=>act(()=>onCancel(post.id))}>Cancel post</button><button type="button" className="sched-btn sched-secondary" onClick={()=>setCancelling(null)}>Keep it</button></div></div>}
      </li>)}
    </ul>
    {error && <p role="alert" className="mt-3 bg-red/10 px-3 py-2 text-[13px] font-semibold text-red">{error}</p>}
  </Sheet>
}
