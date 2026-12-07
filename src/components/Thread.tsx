import { publicAssetUrl } from '../services/publicAssetUrl'
import type { GifItem } from '../services/gifProvider'
import { MediaPickerTrigger } from './GifPicker'
import GifAttachment, { GifPreview } from './GifAttachment'
import { useScrollLock } from './useScrollLock'
import MentionPicker from './MentionPicker'
import ProfileAvatar from './Avatar'
import { galleryArtwork } from '../services/visualAssets.ts'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Person, Post, Reply } from '../types.ts'
import { firstName, relativeTime } from '../services/feedLogic.ts'
import { MAX_REPLY_CHARS, mentionsToTokens, type ActionError } from '../services/socialState.ts'
import Body from './Body.tsx'
import PersonLink from './PersonLink.tsx'
import { AtIcon, CloseIcon, CoinIcon, PhotoIcon } from './icons.tsx'
import ReactionBar from './Reactions.tsx'
import { useDismiss } from './useDismiss.ts'

export interface ThreadProps {
  post: Post; viewer: Person; people: Person[]
  replies: Reply[]; replyTotal: number
  participants: { uid: string; line: string; coins: number; gif?: GifItem }[]; thanksTotal: number
  initialQuoteId?:string; prefill: string; returnFocus: HTMLElement | null
  mineFor(id: string): string[]; countsFor(reply: Reply): Record<string, number>; onReaction(id: string, key: string): void
  readOnly?: boolean; onClose(): void; onSend(body: string, photos: number, quotedReplyId: string | null, requestId: string, gif?: GifItem): ActionError | null
}
const newRequestId = () => `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const tabLabel = (post: Post) => post.lock ? 'locked' : post.type === 'auto' ? 'NXTU' : post.type

/** S04 Thread: replies over the feed. A tall sheet on phone, a side panel on desktop. The feed stays mounted underneath, so closing lands in the same spot. */
export default function Thread(props: ThreadProps) {
  useScrollLock()
  const { post, viewer, people, replies, replyTotal, participants, thanksTotal, prefill, returnFocus, mineFor, countsFor, onReaction, onClose, onSend } = props
  const nameOf = (uid: string) => uid === 'nxtu' ? 'NXTU' : people.find(person => person.uid === uid)?.displayName ?? 'Someone'
  const [text, setText] = useState(prefill)
  const [closing,setClosing]=useState(false)
  const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const close=()=>{if(closing)return;if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){onClose();return}setClosing(true);closeTimer.current=setTimeout(onClose,200)}
  useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current)},[])
  const panel = useRef<HTMLElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { scroll.current?.scrollTo({ top: 0, behavior: 'instant' }) }, [])
  const closeAction = useRef(close)
  useLayoutEffect(() => { closeAction.current = close })
  useEffect(() => {
    const node = panel.current
    const onKey = (event: KeyboardEvent) => {
      const top = [...document.querySelectorAll<HTMLElement>('[role=dialog]')].filter(el => el.getClientRects().length).at(-1)
      if (top !== node) return
      if (event.key === 'Escape') { event.stopImmediatePropagation(); closeAction.current(); return }
      if (event.key !== 'Tab' || !node) return
      const items = [...node.querySelectorAll<HTMLElement>('button:not([disabled]),textarea,input,select,[href],[tabindex]:not([tabindex="-1"])')].filter(el => el.tabIndex >= 0 && el.getClientRects().length)
      const first = items[0], last = items.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus({ preventScroll: true }) }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus({ preventScroll: true }) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const [gif, setGif] = useState<GifItem>()
  const [photo, setPhoto] = useState(false)
  const [quoting, setQuoting] = useState<Reply | null>(replies.find(r=>r.id===props.initialQuoteId)??null)
  const [error, setError] = useState('')
  const [mentionOpen, setMentionOpen] = useState(false)
  const requestId = useRef(newRequestId())
  const box = useRef<HTMLTextAreaElement>(null)
  const listEnd = useRef<HTMLDivElement>(null)
  const seen = useRef(replies.length)
  useLayoutEffect(() => {
    const input = box.current
    if (input) { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 120)}px` }
  }, [text])
  const mentionRef = useDismiss(mentionOpen, () => setMentionOpen(false))
  const isThanks = post.type === 'thanks' && post.thanks !== undefined
  const canSend = !props.readOnly && (text.trim() !== '' || photo || !!gif)
  const hiddenEarlier = Math.max(0, replyTotal - replies.length)

  // Open with the cursor at the end of the box (Say hi arrives with "Welcome, Eugenia!" already in it).
  useEffect(() => { const el = box.current; if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(el.value.length, el.value.length) } }, [])
  // Give the thread back its place when it closes.
  useEffect(() => () => { if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true }) }, [returnFocus])
  // A new reply lands at the bottom (oldest first), so bring it into view.
  useEffect(() => { if (replies.length > seen.current) listEnd.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); seen.current = replies.length }, [replies.length])

  const insert = (value: string) => {
    const el = box.current
    const start = el?.selectionStart ?? text.length, end = el?.selectionEnd ?? text.length
    setText(text.slice(0, start) + value + text.slice(end)); setError('')
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + value.length, start + value.length) })
  }
  const send = () => {
    if (!canSend) return
    const failure = onSend(mentionsToTokens(text, people), photo ? 1 : 0, quoting?.id ?? null, requestId.current, gif)
    if (failure) { setError(failure.message); return }
    setText(''); setPhoto(false); setGif(undefined); setQuoting(null); setError(''); requestId.current = newRequestId(); box.current?.focus({ preventScroll: true })
  }
  const quoted = (reply: Reply) => reply.quotedReplyId ? replies.find(item => item.id === reply.quotedReplyId) : undefined
  const preview = post.type === 'auto' ? post.auto?.headline ?? '' : post.body

  return <>
    <button type="button" tabIndex={-1} aria-hidden="true" onClick={close} className={`thread-backdrop fixed inset-0 z-40 cursor-default bg-scrim/45 ${closing?'thread-closing':''}`} />
    <section ref={panel} role="dialog" aria-modal="true" aria-label="Replies"
      className={`thread-panel ${closing?'thread-closing':''} min-w-0 fixed inset-x-0 bottom-0 top-[6dvh] z-50 flex min-h-0 flex-col border-t-2 border-ink bg-card shadow-[0_-4px_0_var(--color-shadow)] lg:static lg:z-auto lg:w-[420px] lg:shrink-0 lg:border-l lg:border-t-0 lg:border-line lg:shadow-none`}>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
        <h2 className="text-2xl">Replies · {replyTotal}</h2>
        <button type="button" aria-label="Close replies" onClick={close} className="key close-button ml-auto !size-9 !min-w-0"><CloseIcon size={16} /></button>
      </header>

      <div ref={scroll} className="thread-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <details className="thread-context"><summary>{firstName(nameOf(post.authorUid))}’s post</summary>
        <div className="border border-line bg-page p-3">
          <p className="flex items-center gap-2 text-[13px] font-semibold"><PersonLink uid={post.authorUid}>{nameOf(post.authorUid)}</PersonLink>
            <span className="font-label text-[10px] font-normal uppercase tracking-wide text-muted">{relativeTime(post.publishedAt)}{tabLabel(post) !== 'plain' ? ` · ${tabLabel(post)}` : ''}</span></p>
          {post.gif && <GifAttachment item={post.gif} />}
          {preview && <p className="mt-1 line-clamp-3 text-[13px] text-muted"><Body text={preview} people={people} /></p>}
        </div>

        </details>

        {isThanks && <section aria-label="Who said thanks" className="mt-4">
          <h3 className="font-label text-[10px] uppercase tracking-wider text-muted" style={{ fontFamily: 'var(--font-label)' }}>Who said thanks</h3>
          <ul className="mt-2 flex flex-col gap-2 border-l-2 border-gold pl-3">
            {participants.map(item => <li key={item.uid} className="text-[13px]">
              <PersonLink uid={item.uid} className="font-semibold">{firstName(nameOf(item.uid))}</PersonLink>
              {item.coins > 0 && <span className="ml-2 inline-flex items-center gap-1 border border-gold bg-gold text-on-gold px-1.5 py-0.5 font-label text-[10px]"><CoinIcon size={10} />+{item.coins}</span>}
              <p className="text-muted">{item.line}</p>{item.gif && <GifAttachment item={item.gif} />}</li>)}
          </ul>
          <p className="mt-2 text-xs text-muted">{thanksTotal} X-Coins in total.</p>
        </section>}

        <h3 className="mt-5 font-label text-[10px] uppercase tracking-wider text-muted" style={{ fontFamily: 'var(--font-label)' }}>{isThanks ? 'The conversation' : 'Oldest first'}</h3>
        {hiddenEarlier > 0 && <p className="mt-2 text-xs text-muted">{hiddenEarlier} more repl{hiddenEarlier === 1 ? 'y is' : 'ies are'} not part of this demo.</p>}
        {replies.length === 0 && <p className="mt-3 border border-dashed border-line p-4 text-sm text-muted">No replies yet. Start the conversation.</p>}
        <ul className="mt-3 flex flex-col gap-4" aria-label="Replies">
          {replies.map(reply => {
            const original = quoted(reply)
            return <li key={reply.id} className="flex gap-2.5">
              <PersonLink uid={reply.authorUid} label={`View ${nameOf(reply.authorUid)}’s profile`} className="self-start shrink-0"><ProfileAvatar uid={reply.authorUid} name={nameOf(reply.authorUid)} size={32}/></PersonLink>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]"><PersonLink uid={reply.authorUid} className="font-semibold">{nameOf(reply.authorUid)}</PersonLink>
                  <span className="reply-time">{relativeTime(reply.publishedAt)}</span>
                  {reply.byThanked && <span className="border border-gold bg-gold text-on-gold px-1.5 font-label text-[10px] uppercase tracking-wide">Thanked</span>}
                  {reply.entry && <span className="border border-ink px-1.5 font-label text-[10px] uppercase tracking-wide">Took it</span>}</p>
                {original && <blockquote className="mt-1 border-l-2 border-ink bg-page px-2 py-1 text-xs text-muted"><PersonLink uid={original.authorUid} className="font-semibold text-ink">{firstName(nameOf(original.authorUid))}</PersonLink> <span className="line-clamp-1"><Body text={original.body || original.gif?.title || ''} people={people} /></span></blockquote>}
                {reply.body !== '' && <p className="mt-1 whitespace-pre-line text-sm leading-5"><Body text={reply.body} people={people} /></p>}
                {reply.gif && <GifAttachment item={reply.gif} />}
                {reply.photos > 0 && <div role="img" aria-label="Demo image" style={{backgroundImage:`url(${publicAssetUrl(galleryArtwork[0])})`}} className="demo-art mt-2 grid aspect-[4/3] w-full max-w-[260px] place-items-center bg-line-soft font-label text-[10px] uppercase tracking-wider text-muted"><span className="rounded bg-black/70 px-2 py-1 text-white">Demo artwork</span></div>}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <ReactionBar counts={countsFor(reply)} mine={mineFor(reply.id)} onReact={key => onReaction(reply.id, key)} panel="below" hideEmpty />
                  <button type="button" onClick={() => { setQuoting(reply); box.current?.focus({ preventScroll: true }) }} className="reply-quote-action px-2 text-[13px] font-semibold text-muted hover:text-ink">Reply</button>
                </div>
              </div>
            </li>
          })}
        </ul>
        <div ref={listEnd} aria-hidden="true" />
      </div>

      <fieldset disabled={props.readOnly} className="min-w-0 w-full shrink-0 border-t border-line bg-card p-3">
        {props.readOnly && <p className="mb-2 text-sm text-muted">This group is closed and read only.</p>}
        {quoting && <p className="mb-2 flex items-center justify-between gap-2 border-l-2 border-ink bg-page px-2 py-1 text-xs">
          <span className="min-w-0 truncate">Replying to <PersonLink uid={quoting.authorUid} className="font-semibold">{firstName(nameOf(quoting.authorUid))}</PersonLink>: <span className="text-muted"><Body text={quoting.body || quoting.gif?.title || ''} people={people} /></span></span>
          <button type="button" aria-label="Stop quoting" onClick={() => setQuoting(null)} className="close-button quote-close shrink-0"><CloseIcon size={12} /></button></p>}
        <div className="reply-writing relative border border-line bg-card">
          <label htmlFor="reply-box" className="sr-only">Write a reply</label>
          {gif && <GifPreview item={gif} onRemove={() => setGif(undefined)} />}
          <textarea id="reply-box" ref={box} value={text} rows={1} maxLength={MAX_REPLY_CHARS} placeholder="Write a reply..."
            onChange={event => { setText(event.target.value); setError('') }}
            onKeyDown={event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); send() } }}
            className="block w-full resize-none bg-transparent px-3 pb-1 pt-2.5 text-[15px] outline-none" />
          {photo && <p className="mx-2 mb-1 flex items-center justify-between border border-line bg-page px-2 py-1 text-xs"><span className="flex items-center gap-1.5"><PhotoIcon size={14} />Demo photo attached (simulated)</span><button type="button" onClick={() => setPhoto(false)} className="font-semibold underline">Remove</button></p>}
          <div className="flex items-center gap-1 px-1.5 pb-1.5">
            <MediaPickerTrigger customerId={viewer.uid} onEmoji={insert} onOpen={() => setMentionOpen(false)} onSelect={item => { setGif(item); setError('') }} />
            <button type="button" aria-label="Add a photo (simulated)" aria-pressed={photo} onClick={() => setPhoto(value => !value)} className={`grid size-8 place-items-center hover:text-ink ${photo ? 'text-ink' : 'text-muted'}`}><PhotoIcon size={18} /></button>
            <div ref={mentionRef} className="relative">
              <button type="button" aria-label="Mention someone" aria-expanded={mentionOpen} onClick={() => { setMentionOpen(open => !open) }} className="grid size-8 place-items-center text-muted hover:text-ink"><AtIcon size={18} /></button>
              {mentionOpen && <MentionPicker anchor={mentionRef} people={people} viewerUid={viewer.uid} onChoose={person=>{insert(`@${person.displayName} `);setMentionOpen(false)}}/>}
            </div>
            <button type="button" disabled={!canSend} data-disabled-reason="Write a reply or add a photo or GIF first." title={!canSend ? "Write a reply or add a photo or GIF first." : undefined} onClick={send}
              className="thread-send ml-auto h-8 border-2 border-purple bg-purple px-3 text-[13px] font-bold text-on-purple disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-hint">Send</button>
          </div>
        </div>
        {error && <p role="alert" className="mt-2 text-xs font-semibold text-red">{error}</p>}
      </fieldset>
    </section>
  </>
}
