import DateTimeField from './DateTimeField'
import { useRef, useState } from 'react'
import type { Person, Post } from '../types.ts'
import { formatUtc } from '../services/feedLogic.ts'
import type { ActionError, ScheduledPost } from '../services/socialState.ts'
import Body from './Body.tsx'
import Sheet from './Sheet.tsx'

interface ScheduledSheetProps {
  initialTab?: 'scheduled'|'drafts'; drafts:Post[]
  onEdit(postId:string,draft:boolean):void; onSaveDraft(postId:string):ActionError|null
  onReschedule(postId:string,iso:string):ActionError|null; items: ScheduledPost[]; people: Person[]; returnFocus: HTMLElement | null; onClose(): void
  onPostNow(postId: string, requestId: string): ActionError | null; onDelete(postId: string): ActionError | null
}
const newRequestId = () => `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export default function ScheduledSheet({ initialTab='scheduled', drafts, onEdit, onSaveDraft, onReschedule, items, people, returnFocus, onClose, onPostNow, onDelete }: ScheduledSheetProps) {
  const keys = useRef<Record<string, string>>({})
  const [tab,setTab]=useState(initialTab)
  const [error, setError] = useState('')
  const [editing,setEditing]=useState<string|null>(null),[draft,setDraft]=useState('')
  const [deleting,setDeleting]=useState<string|null>(null)
  const act = (run: () => ActionError | null) => { const failure = run(); setError(failure ? failure.message : ''); return !failure }
  return <Sheet title={tab==='scheduled'?'Scheduled.':'Drafts.'} onClose={onClose} returnFocus={returnFocus}>
    <div role="group" aria-label="Your unpublished messages" className="unpublished-tabs flex gap-3 mb-3">
      <button type="button" className="motion-chip px-3 py-2" aria-pressed={tab==='scheduled'} onClick={()=>{setTab('scheduled');setError('')}}>Scheduled · {items.length}</button>
      <button type="button" className="motion-chip px-3 py-2" aria-pressed={tab==='drafts'} onClick={()=>{setTab('drafts');setError('')}}>Drafts · {drafts.length}</button>
    </div>
    <p className="text-[13px] text-muted">Only you see these until they go out.</p>
    {tab==='scheduled' && items.length === 0 && <p className="mt-3 border border-dashed border-line p-4 text-sm text-muted">Nothing is waiting. Use the clock beside Post to schedule one.</p>}
    {tab==='drafts' && !drafts.length && <p className="mt-3 text-sm text-muted">No saved drafts.</p>}
    <ul className="mt-3 flex flex-col gap-3">
      {(tab==='scheduled'?items:drafts.map(post=>({post,scheduledFor:null}))).map(({ post, scheduledFor }) => <li key={post.id} data-unpublished={post.id} className="scheduled-card border border-line bg-card p-4">
        <p className="font-label text-[10px] uppercase tracking-wider text-muted">{post.type === 'plain' ? 'Post' : post.type}{scheduledFor && ` · ${formatUtc(scheduledFor)}`}</p>
        <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm"><Body text={post.body === '' ? 'Photos only' : post.body} people={people} /></p>
        {post.photos>0 && <p className="mt-2 text-xs text-muted">{post.photos} attached {post.photos===1?'photo':'photos'}</p>}
        <div className="scheduled-actions mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={()=>onEdit(post.id,tab==='drafts')} className="primary-button px-3 py-2 text-[13px]">{tab==='drafts'?'Continue writing':'Edit message'}</button>
          {scheduledFor && <>
            <button type="button" onClick={()=>{setEditing(post.id);setDraft(scheduledFor);setDeleting(null)}} className="tactile-white px-3 py-2 text-[13px]">Reschedule post</button>
            <button type="button" onClick={() => act(() => onPostNow(post.id, keys.current[post.id] ??= newRequestId()))} className="tactile-white px-3 py-2 text-[13px]">Post now</button>
            <button type="button" onClick={()=>act(()=>onSaveDraft(post.id))} className="tactile-white px-3 py-2 text-[13px]">Cancel schedule &amp; save to drafts</button>
            <button type="button" onClick={()=>{setDeleting(post.id);setEditing(null)}} className="px-3 py-2 text-[13px] font-bold text-red">Delete message</button>
          </>}
        </div>
        {editing===post.id&&scheduledFor&&<div className="mt-3 border-t border-line pt-3"><DateTimeField label="Goes out" value={draft} onChange={setDraft}/><div className="scheduled-actions flex gap-3"><button type="button" className="primary-button px-3 py-2 text-sm" onClick={()=>{if(act(()=>onReschedule(post.id,draft)))setEditing(null)}}>Save schedule</button><button type="button" className="text-sm" onClick={()=>setEditing(null)}>Keep original</button></div></div>}
        {deleting===post.id&&<div className="mt-3 border-t border-line pt-3" role="group" aria-label="Confirm deletion"><p className="text-sm">Delete this scheduled message? This cannot be undone.</p><div className="scheduled-actions mt-2 flex gap-3"><button type="button" className="primary-button px-3 py-2 text-sm" onClick={()=>{if(act(()=>onDelete(post.id)))setDeleting(null)}}>Delete permanently</button><button type="button" className="px-3 py-2 text-sm" onClick={()=>setDeleting(null)}>Keep message</button></div></div>}
      </li>)}
    </ul>
    {error && <p role="alert" className="mt-3 bg-red/10 px-3 py-2 text-[13px] font-semibold text-red">{error}</p>}
  </Sheet>
}
