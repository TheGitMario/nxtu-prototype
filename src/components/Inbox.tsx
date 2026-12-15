import ReleaseState from './ReleaseState'
import type { GifItem } from '../services/gifProvider'
import { MediaPickerTrigger } from './GifPicker'
import { GifPreview } from './GifAttachment'
import { useState } from 'react'
import type { Balance, InboxItem, Person } from '../types'
import { DEMO_NOW, relativeTime } from '../services/feedLogic'
import { inboxAttentionCount } from '../services/inboxBadge'
import PersonLink from './PersonLink'
import Body from './Body'
import Avatar from './Avatar'
import { CoinIcon } from './icons'

interface Props {
  onFeed():void;
  rows: InboxItem[]; done: string[]; read: string[]; people: Person[]; itemNames: Record<string,string>
  balances: Balance; eventCounts: Record<string,number>; eventGoing: Record<string,boolean>
  onLedger(opener: HTMLElement): void; onRead(ids: string[]): void; onOpen(row: InboxItem, opener: HTMLElement): void
  onRespond(row: InboxItem, going: boolean): void; viewerUid: string; onReply(row: InboxItem, body: string, requestId: string, gif?: GifItem): string | null
}
function Row({ row, read, people, itemNames, balances, eventCounts, eventGoing, onRead, onOpen, onReply, onLedger, onRespond, done, viewerUid }: Omit<Props,'rows'> & { row: InboxItem }) {
  const [replying,setReplying] = useState(row.needsAction && !!row.postId && row.id !== 'in-reply-lucia'), [body,setBody] = useState(''), [error,setError] = useState('')
  const [gif, setGif] = useState<GifItem>()
  const canSend = !!body.trim() || !!gif
  const nameOf = (uid: string) => people.find(person => person.uid === uid)?.displayName ?? 'NXTU'
  const actor = row.actorUids[0], passiveThread = !row.needsAction && !!row.postId && ['reply','reactions'].includes(row.kind)
  const send = () => { if (!canSend) { setError('Write a reply or add a GIF.'); return } const failure = onReply(row,body,`inbox-${row.id}-${crypto.randomUUID()}`,gif); if (failure) { setError(failure); return } setBody(''); setGif(undefined); setReplying(false) }
  const open = (opener: HTMLElement) => { if (row.kind === 'reward') { onRead([row.id]); onLedger(opener) } else onOpen(row,opener) }
  return <li className={`inbox-row ${row.needsAction ? 'inbox-needs-action' : ''}`} data-notification={row.id}>
    {passiveThread && <button type="button" className="notification-row-open" aria-label={`Open ${row.kind === 'reactions' ? 'reactions on' : 'reply from'} ${row.actorUids.map(nameOf).join(' and ')}`} onClick={e => open(e.currentTarget)}/>}
    {!read.includes(row.id) && <span className="notification-unread" aria-label="Unread"/>}
    <div className="notification-identity">{actor ? row.actorUids.length > 1 ? <span className="notification-actors">{row.actorUids.slice(0,2).map(uid => <PersonLink key={uid} uid={uid} label={`View ${nameOf(uid)}’s profile`}><Avatar uid={uid} name={nameOf(uid)} size={30}/></PersonLink>)}</span> : <PersonLink uid={actor} label={`View ${nameOf(actor)}’s profile`}><Avatar uid={actor} name={nameOf(actor)} size={40}/></PersonLink> : row.delta ? <CoinIcon size={36}/> : <span className="notification-system">N</span>}</div>
    <div className="notification-content"><p className="notification-copy">{row.delta && row.kind === 'reward' ? <><strong>+{row.delta} {itemNames[row.itemTypeId!]}</strong> <Body text={row.text} people={people}/></> : <>{row.actorUids.map((uid,index) => <span key={uid}>{index > 0 && (index === row.actorUids.length - 1 ? ' and ' : ', ')}<PersonLink uid={uid} className="font-semibold">{nameOf(uid)}</PersonLink></span>)}{actor && ' '}<Body text={row.text} people={people}/></>}</p>
      {row.delta && row.kind !== 'reward' ? <p className="notification-coin">+{row.delta} {itemNames[row.itemTypeId!]}</p> : null}
      {row.eventId && row.needsAction && <div className="notification-rsvp"><button type="button" className="primary-button" onClick={() => onRespond(row,true)}>I’m in</button><button type="button" className="tactile-white" onClick={() => onRespond(row,false)}>Can’t</button><span className="notification-going">{eventCounts[row.eventId] ?? 0} going</span></div>}
      {replying && row.needsAction && <div className="inline-quick-reply">{gif && <GifPreview item={gif} onRemove={() => setGif(undefined)} />}<label className="sr-only" htmlFor={`reply-${row.id}`}>Your reply to {nameOf(actor)}</label><textarea id={`reply-${row.id}`} value={body} maxLength={4000} rows={1} placeholder={`Reply to ${nameOf(actor).split(' ')[0]}…`} onChange={event => { setBody(event.target.value); setError('') }} onKeyDown={event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); send() } }}/><MediaPickerTrigger customerId={viewerUid} onEmoji={value => setBody(current => current + value)} onSelect={item => { setGif(item); setError('') }} /><button type="button" disabled={!canSend} data-disabled-reason="Write a reply or add a GIF." title={!canSend ? "Write a reply or add a GIF." : undefined} onClick={send} className="primary-button">Send reply</button>{error && <p role="alert">{error}</p>}</div>}
      <div className="notification-meta">{done.includes(row.id) && <span className="inbox-done">✓ {row.eventId ? eventGoing[row.eventId] ? 'You’re in' : 'Not going' : 'You replied'}</span>}{!!row.delta && row.itemTypeId && <span className="notification-balance">{(balances[row.itemTypeId] ?? 0).toLocaleString('en-US')} now</span>}<time dateTime={row.publishedAt}>{relativeTime(row.publishedAt)}</time>{!passiveThread && <button type="button" onClick={event => open(event.currentTarget)}>{row.kind === 'reward' ? 'See history' : row.target === 'referral' ? 'See referrals' : row.target === 'client' ? 'See profile' : row.target === 'moderation' ? 'See message' : row.target === 'vault' ? 'See your orders' : row.kind === 'trophy' ? 'See achievements' : row.eventId ? 'Open the event' : 'Open thread'}</button>}{!!row.delta && row.kind !== 'reward' && <button type="button" onClick={event => { onRead([row.id]); onLedger(event.currentTarget) }}>See history</button>}{row.needsAction && row.postId && <button type="button" aria-expanded={replying} onClick={() => { setReplying(value => !value); onRead([row.id]) }}>{replying ? 'Cancel' : 'Reply'}</button>}</div>
    </div>
  </li>
}
export default function Inbox(props: Props) {
  const [older,setOlder] = useState(false)
  const today = new Date(DEMO_NOW).toISOString().slice(0,10)
  const previous = props.rows.filter(row => !row.needsAction && row.publishedAt.slice(0,10) < today)
  const unread = props.rows.filter(row => !props.read.includes(row.id)).length
  const sections = [{ title:'Needs you',rows:props.rows.filter(row => row.needsAction) },{ title:'Today',rows:props.rows.filter(row => !row.needsAction && row.publishedAt.slice(0,10) >= today) }, ...(older && previous.length ? [{title:'Earlier',rows:previous}] : [])]
  return <section aria-label="Inbox" className="inbox-view"><header className="inbox-heading"><h1 className="screen-title">Inbox<span className="sheet-title-stop">.</span></h1><button type="button" disabled={!unread} onClick={() => props.onRead(props.rows.map(row => row.id))}>Mark all read</button></header>
    {!props.rows.length && <ReleaseState kind="empty" title="You’re all caught up" detail="Nothing needs you right now. New replies, thanks and invites land here." action="Go to Feed" onAction={props.onFeed}/>}
    {props.rows.length > 0 && sections.map(section => <section key={section.title} className={`inbox-section ${section.title === 'Needs you' ? 'needs-you-section' : ''}`} aria-label={section.title}><h2 className="section-label">{section.title}{section.title === 'Needs you' && section.rows.length > 0 && <span className="needs-you-count" aria-label={`${inboxAttentionCount(section.rows,[])} conversations needing a response`}>{inboxAttentionCount(section.rows,[])}</span>}</h2>{section.rows.length ? <ul className="inbox-list">{section.rows.map(row => <Row key={row.id} {...props} row={row}/>)}</ul> : <p className="inbox-empty">{section.title === 'Needs you' ? 'Nothing waiting on you.' : 'No notifications here yet.'}</p>}{section.title === 'Today' && previous.length > 0 && <button type="button" className="inbox-older" aria-expanded={older} onClick={() => setOlder(value => !value)}>{older ? 'Show today only' : `Show older activity (${previous.length})`}</button>}</section>)}
  </section>
}
