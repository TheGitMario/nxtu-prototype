import type { GifItem } from '../services/gifProvider'
import GifAttachment from './GifAttachment'
import ReplyEditor from './ReplyEditor'
import Avatar from './Avatar'
import { useRef, useState } from 'react'
import type { Person, Post } from '../types.ts'
import { firstName } from '../services/feedLogic.ts'
import { MAX_THANKS_LINE, THANKS_SHORTCUTS, mentionsToTokens, type ActionError } from '../services/socialState.ts'
import { CoinIcon } from './icons.tsx'
import Sheet from './Sheet.tsx'
import PersonLink from './PersonLink.tsx'

interface ThanksSheetProps {
  viewer:Person;post: Post; people: Person[]; held: number; returnFocus: HTMLElement | null
  onClose(): void; onSend(line: string, coins: number, requestId: string, gif?: GifItem): ActionError | null
}
const newRequestId = () => `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** S30 Say thanks too: the original line for context, your line, optional coins from your own balance. It joins the card. */
export default function ThanksSheet({ viewer,post, people, held, returnFocus, onClose, onSend }: ThanksSheetProps) {
  const nameOf = (uid: string) => people.find(person => person.uid === uid)?.displayName ?? 'Someone'
  const [line, setLine] = useState('')
  const [gif, setGif] = useState<GifItem>()
  const [coins, setCoins] = useState(0)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const requestId = useRef(newRequestId())
  const to = firstName(nameOf(post.thanks!.toUid))
  const clamp = (value: number) => Number.isFinite(value) ? Math.min(held, Math.max(0, Math.floor(value))) : 0
  const send = () => {
    if (sending || (line.trim() === '' && !gif)) return
    setSending(true)
    const failure = onSend(mentionsToTokens(line,people), coins, requestId.current, gif)
    if (failure) { setError(failure.message); setSending(false) }
  }
  return <Sheet className="thanks-sheet" title="Say thanks too" onClose={onClose} returnFocus={returnFocus} footer={(<div className="flex justify-end gap-2">
      <button type="button" onClick={onClose} className="h-10 border-2 border-line bg-card px-4 text-sm font-bold">Not now</button>
      <button type="button" disabled={(line.trim() === '' && !gif) || sending} data-disabled-reason={sending ? 'Your thanks are being sent.' : 'Write a thank-you message or add a GIF.'} onClick={send}
        className="participation-send h-10 border-2 border-purple bg-purple px-4 text-sm font-bold text-on-purple shadow-[2px_2px_0_var(--color-shadow)] disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-hint disabled:shadow-none">Say thanks{coins > 0 ? ` · ${coins}` : ''}</button>
    </div>)}>
    <blockquote className="original-thanks"><Avatar uid={post.authorUid} name={nameOf(post.authorUid)} size={30}/><div>
      <p className="font-semibold"><PersonLink uid={post.authorUid}>{firstName(nameOf(post.authorUid))}</PersonLink> → <PersonLink uid={post.thanks!.toUid}>{to}</PersonLink></p>
      {post.body && <p className="mt-1 line-clamp-3">{post.body}</p>}
      {post.gif && <GifAttachment item={post.gif} preview />}
    </div></blockquote>
    <label className="mt-4 block font-label text-[10px] uppercase tracking-wider text-muted" htmlFor="thanks-line">Your line</label>
    <ReplyEditor id="thanks-line" text={line} onChange={value=>{setLine(value);setError('')}} people={people} viewerUid={viewer.uid} gif={gif} onGif={item=>{setGif(item);setError('')}} maxLength={MAX_THANKS_LINE} placeholder={`Say it in your own words, ${to} will read it.`}/>

    <p className="mt-1 text-right font-label text-[10px] text-muted">{line.length} / {MAX_THANKS_LINE}</p>

    <fieldset className="mt-3">
      <legend className="font-label text-[10px] uppercase tracking-wider text-muted">Add X-Coins, optional</legend>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {[0, ...THANKS_SHORTCUTS].map(amount => <button key={amount} type="button" disabled={amount > held} aria-pressed={coins === amount} onClick={() => { setCoins(amount); setError('') }}
          className={`motion-chip h-9 border-2 px-3 font-label text-xs ${coins === amount ? 'border-ink bg-action text-on-action' : 'border-line bg-card text-ink hover:border-ink'} disabled:cursor-not-allowed disabled:text-hint disabled:hover:border-line`}>{amount === 0 ? 'None' : amount}</button>)}
        <label className="ml-auto flex items-center gap-2 text-xs text-muted">Exact
          <input type="number" min={0} max={held} step={1} value={coins} aria-label="Exact X-Coins" onChange={event => { setCoins(clamp(event.target.valueAsNumber)); setError('') }} className="h-9 w-20 border-2 border-line bg-card px-2 text-sm text-ink" /></label>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><CoinIcon size={14} />You hold {held.toLocaleString('en-US')} X-Coins. You can never give more than that.{coins > 0 && ` You will have ${(held - coins).toLocaleString('en-US')} left.`}</p>
    </fieldset>

    {error && <p role="alert" className="mt-3 bg-red/10 px-3 py-2 text-[13px] font-semibold text-red">{error}</p>}

  </Sheet>
}
