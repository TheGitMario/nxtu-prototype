import { isAdministrator } from '../services/permissions'
import { publicAssetUrl } from '../services/publicAssetUrl'
import { MediaPickerTrigger } from './GifPicker'
import { GifPreview } from './GifAttachment'
import DateTimeField from './DateTimeField'
import { dateTimeParts } from '../services/scheduling'
import MentionPicker from './MentionPicker'
import { galleryArtwork } from '../services/visualAssets.ts'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Group, ItemTypeId, Person, Profile, Post } from '../types.ts'
import { formatUtc } from '../services/feedLogic.ts'
import { MAX_PHOTOS, MAX_POST_CHARS, MAX_THANKS_LINE, POST_CLOCK, mentionsToTokens, pollEndsAt, type ActionError, type AddOn, type PostInput } from '../services/socialState.ts'
import { AdminPanel, ChallengePanel, PollPanel, ThankPanel, type AdminState, type ChallengeState, type PollState, type ThanksState } from './ComposerPanels.tsx'
import { AtIcon, ClockIcon, HeartIcon, QuestionIcon, CloseIcon, PhotoIcon, ChallengeIcon, PollIcon, CameraIcon } from './icons.tsx'
import Sheet from './Sheet.tsx'
import { useDismiss } from './useDismiss.ts'

type Kind = 'none' | 'thanks' | 'challenge' | 'poll'
export interface ComposerDraft {
  text: string; groupId: string; kind: Kind; gif?: Post['gif']
  photos: number[]; captures: string[]; mode: 'now' | 'schedule'; scheduleAt: string
  thanks: ThanksState; challenge: ChallengeState; poll: PollState; admin: AdminState; question?: boolean
}
export interface ComposerProps {
  draft?: ComposerDraft
  onDraftChange?(draft: ComposerDraft): void
  initialPost?: Post
  initialSchedule?: string
  onSaveDraft?(input:Omit<PostInput, 'viewer' | 'requestId'>):ActionError|null
  editingScheduled?: boolean
  initialGroupId?: string
  initialThanksUid?: string
  viewer: Person; people: Person[]; profiles: Profile[]; groups: Group[]; items: { id: ItemTypeId; name: string }[]; held: number
  returnFocus: HTMLElement | null; onClose(): void
  onSend(input: Omit<PostInput, 'requestId' | 'viewer'>, requestId: string): ActionError | null
}
const newRequestId = () => `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const DEMO_PHOTOS = 6
const pad = (n: number) => String(n).padStart(2, '0')
/** datetime-local works in the viewer's own zone. The post stores UTC. */
const toLocalInput = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }
const fromLocalInput = (value: string): string | null => { const ms = new Date(value).getTime(); return value !== '' && Number.isFinite(ms) ? new Date(ms).toISOString() : null }
const atNine = (offsetDays: number) => { const d = new Date(POST_CLOCK + offsetDays * 86_400_000); d.setHours(9, 0, 0, 0); return toLocalInput(d.getTime()) }
const keyLabel: Record<Exclude<Kind, 'none'>, string> = { thanks: 'Thank', challenge: 'Challenge', poll: 'Poll' }
const postLabel: Record<Kind, string> = { none: 'Post', thanks: 'Send thanks', challenge: 'Post challenge', poll: 'Post poll' }
const label = 'font-label text-[10px] uppercase tracking-wider text-muted'

/** S05: add-ons share a scrollable body; submit and the scheduling clock stay in the sheet footer. */
export default function Composer({ viewer, people, profiles, groups, items, held, returnFocus, onClose, onSend, initialThanksUid, initialGroupId, initialPost, initialSchedule, editingScheduled, draft, onDraftChange }: ComposerProps) {
  const isAdmin = isAdministrator(viewer)
  const myGroups = groups.filter(group => group.memberUids.includes(viewer.uid) && group.status !== 'closed')
  const [kind, setKind] = useState<Kind>(draft?.kind ?? (initialPost ? (initialPost.type === 'plain' ? 'none' : initialPost.type as Kind) : initialThanksUid ? 'thanks' : 'none'))
  const [text, setText] = useState(draft?.text ?? initialPost?.body.replace(/@\{([^}]+)\}/g, (token,uid)=>{const person=people.find(p=>p.uid===uid);return person?`@${person.displayName}`:token}) ?? '')
  const [gif, setGif] = useState(draft?.gif ?? initialPost?.gif)
  const [photos, setPhotos] = useState<number[]>(draft?.photos ?? (initialPost && !initialPost.photoUrls ? Array.from({length:initialPost.photos},(_,i)=>i) : []))
  const [captures,setCaptures]=useState<string[]>(draft?.captures ?? initialPost?.photoUrls ?? [])
  const camera=useRef<HTMLInputElement>(null)
  const [groupId, setGroupId] = useState(draft?.groupId ?? initialPost?.groupId ?? initialGroupId ?? '')
  const [mode, setMode] = useState<'now' | 'schedule'>(draft?.mode ?? (initialSchedule ? 'schedule' : 'now'))
  const [scheduleAt, setScheduleAt] = useState(() => draft?.scheduleAt ?? (initialSchedule ? dateTimeParts(initialSchedule,false) : atNine(1)))
  const [thanks, setThanks] = useState<ThanksState>(draft?.thanks ?? { toUid: initialPost?.thanks?.toUid ?? initialThanksUid ?? null, coins: initialPost?.thanks?.coins ?? 0, query: '' })
  const [challenge, setChallenge] = useState<ChallengeState>(() => {
    if (draft) return draft.challenge
    const defaults:ChallengeState = { template: '', photoRequired: false, minWords: 5, maxWords: 40, replies: 'public', hasEnd: false, endAt: atNine(3), rewardOn: false, rewardItem: 'xcoin', rewardEach: 20, rewardMax: 50, frequency: 'once', maxAmount: 100, maxAmountOn: false, milestoneOn: false, milestoneTarget: 5, milestoneAction: 'reward', milestoneItem: 'arena_token' }
    const c=initialPost?.challenge, rw=initialPost?.reward, m=initialPost?.milestone
    return c ? {...defaults, template:c.template, photoRequired:c.photoRequired, minWords:c.minWords, maxWords:c.maxWords, replies:c.replies, hasEnd:!!c.endsAt, endAt:c.endsAt?dateTimeParts(c.endsAt,false):defaults.endAt,
      rewardOn:!!rw, rewardItem:rw?.itemTypeId??defaults.rewardItem, rewardEach:rw?.amountEach??defaults.rewardEach, rewardMax:rw?.maxPeople??null, frequency:rw?.frequency==='max_amount'?'always':rw?.frequency??'once', maxAmount:rw?.maxAmount??defaults.maxAmount, maxAmountOn:rw?.maxAmount!=null,
      milestoneOn:!!m, milestoneTarget:m?.target??defaults.milestoneTarget, milestoneAction:m?.action??defaults.milestoneAction, milestoneItem:m?.itemTypeId??defaults.milestoneItem} : defaults
  })
  const [poll, setPoll] = useState<PollState>(()=>draft?.poll ?? (initialPost?.poll ? {options:initialPost.poll.options.map(o=>o.label),duration:'date',endAt:dateTimeParts(initialPost.poll.endsAt!,false),promptType:initialPost.poll.promptType??'poll',correctIndex:initialPost.poll.correctIndex??0,rewardOn:!!initialPost.poll.reward,rewardItem:initialPost.poll.reward?.itemTypeId??'candy_cane',rewardAmount:initialPost.poll.reward?.amount??1,rewardMax:initialPost.poll.reward ? initialPost.poll.reward.maxPeople ?? null : undefined} : { options: ['', ''], duration: '3d', endAt: atNine(3), promptType: 'poll', correctIndex: 0, rewardOn: false, rewardItem: 'candy_cane', rewardAmount: 1 }))
  const [question, setQuestion] = useState(draft?.question ?? !!initialPost?.question)
  const [admin, setAdmin] = useState<AdminState>(draft?.admin ?? { lockOn: !!initialPost?.lock, lockItem: initialPost?.lock?.itemTypeId ?? 'candy_cane', lockAmount: initialPost?.lock?.amount ?? 3, banner: false })
  useLayoutEffect(() => {
    onDraftChange?.({text, groupId, kind, gif, photos, captures, mode, scheduleAt, thanks, challenge, poll, admin, question})
  }, [onDraftChange, text, groupId, kind, gif, photos, captures, mode, scheduleAt, thanks, challenge, poll, admin, question])
  const [mentionOpen, setMentionOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)
  const requestId = useRef(newRequestId())
  const box = useRef<HTMLTextAreaElement>(null)
  const mentionRef = useDismiss(mentionOpen, () => setMentionOpen(false))
  const menuRef = useDismiss(menuOpen, () => setMenuOpen(false))

  const scheduling = mode === 'schedule' && kind !== 'thanks'
  const restricted = !!groupId
  const scheduledIso = scheduling ? fromLocalInput(scheduleAt) : null
  const startMs = scheduledIso ? Date.parse(scheduledIso) : POST_CLOCK
  const endMin = toLocalInput(startMs)
  const limit = kind === 'thanks' ? MAX_THANKS_LINE : MAX_POST_CHARS
  const filledOptions = poll.options.filter(option => option.trim() !== '').length
  const canPost = !sending && (kind === 'none' ? text.trim() !== '' || !!gif || photos.length + captures.length > 0
    : kind === 'thanks' ? thanks.toUid !== null && (text.trim() !== '' || !!gif)
    : kind === 'challenge' ? text.trim() !== '' && challenge.template.trim() !== ''
    : text.trim() !== '' && filledOptions >= 2)

  const choose = (next: Kind) => { setQuestion(false); if(editingScheduled && next==='thanks'){setError('Thanks send right away. A scheduled post can’t become a thank-you. Cancel it and send thanks instead.');return} setKind(current => current === next ? 'none' : next); setError(''); if (next === 'thanks') setMode('now') }
  const insert = (value: string) => {
    const el = box.current
    const start = el?.selectionStart ?? text.length, end = el?.selectionEnd ?? text.length
    setText(text.slice(0, start) + value + text.slice(end)); setError('')
    requestAnimationFrame(() => { el?.focus({ preventScroll: true }); el?.setSelectionRange(start + value.length, start + value.length) })
  }
  const togglePhoto = (index: number) => { setError(''); setPhotos(list => list.includes(index) ? list.filter(item => item !== index) : list.length + captures.length >= MAX_PHOTOS ? list : [...list, index]) }

  const build = (): Omit<PostInput, 'requestId' | 'viewer'> | string => {
    if (scheduling && scheduledIso === null) return 'Pick a day and time to schedule it.'
    let addOn: AddOn = { kind: 'none' }
    if (kind === 'thanks') addOn = { kind: 'thanks', toUid: thanks.toUid ?? '', coins: thanks.coins }
    if (kind === 'challenge') {
      const endsAt = challenge.hasEnd ? fromLocalInput(challenge.endAt) : null
      if (challenge.hasEnd && endsAt === null) return 'Pick when the challenge ends.'
      addOn = { kind: 'challenge', template: challenge.template, photoRequired: challenge.photoRequired, minWords: challenge.minWords, maxWords: challenge.maxWords, replies: challenge.replies, endsAt,
        milestone: isAdmin && challenge.rewardOn && challenge.milestoneOn ? { target:challenge.milestoneTarget, action:'reward', itemTypeId:challenge.rewardItem } : null,
        reward: isAdmin && challenge.rewardOn ? { itemTypeId: challenge.rewardItem, amountEach: challenge.rewardEach, maxPeople: challenge.rewardMax, frequency: challenge.frequency==='max_amount'?'always':challenge.frequency, maxAmount: challenge.maxAmountOn===false?null:Math.max(challenge.maxAmount,challenge.rewardEach) } : null }
    }
    if (kind === 'poll') {
      const endsAt = poll.duration === 'date' ? fromLocalInput(poll.endAt) : pollEndsAt(poll.duration, startMs)
      if (endsAt === null) return 'Pick when the poll ends.'
      addOn = { kind: 'poll', options: poll.options, endsAt, promptType:poll.promptType, correctIndex:Math.min(poll.correctIndex,poll.options.length-1),
        reward: isAdmin && poll.promptType==='trivia' && poll.rewardOn ? { itemTypeId: poll.rewardItem ?? 'candy_cane', amount: poll.rewardAmount ?? 1, maxPeople: poll.rewardMax === undefined ? 50 : poll.rewardMax } : null }
    }
    return { groupId: groupId === '' ? null : groupId, body: mentionsToTokens(text, people), photos: photos.length + captures.length, photoUrls:[...photos.map(index=>galleryArtwork[index % galleryArtwork.length]),...captures], addOn, ...(gif ? { gif } : {}),
      lock: isAdmin && (kind === 'none' || kind === 'challenge') && admin.lockOn ? { itemTypeId: admin.lockItem, amount: admin.lockAmount } : null,
      putInBanner: isAdmin && admin.banner && !scheduling && !restricted, scheduledFor: scheduledIso, question: kind === 'none' && question }
  }
  const send = () => {
    // One submit per open composer: a double click never sends twice, and the request key backs that up in the service.
    if (sendingRef.current || !canPost) return
    const input = build()
    if (typeof input === 'string') { setError(input); return }
    sendingRef.current = true; setSending(true)
    const failure = onSend(input, requestId.current)
    if (failure) { setError(failure.message); sendingRef.current = false; setSending(false) }
  }

  const action = <div ref={menuRef} className="relative flex shrink-0">
    <button type="button" disabled={!canPost} data-disabled-reason={sending ? 'Your post is being sent.' : kind === 'thanks' ? 'Choose someone to thank and write a message or add a GIF.' : kind === 'challenge' ? 'Write your challenge and its reply template.' : kind === 'poll' ? 'Write a question and at least two options.' : 'Write something or add a photo or GIF first.'} onClick={send}
      className="composer-submit h-10 whitespace-nowrap border-2 border-purple bg-purple px-4 text-sm font-bold text-on-purple disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-hint">{editingScheduled ? 'Save changes' : scheduling ? 'Schedule' : kind === 'none' && question ? 'Post question' : postLabel[kind]}</button>
    <button type="button" aria-label="Schedule post" disabled={kind==='thanks'} aria-expanded={menuOpen} onClick={() => { setMenuOpen(open=>!open);setMode('schedule') }}
      className="composer-schedule ml-2 grid size-11 place-items-center border border-line bg-card text-accent disabled:opacity-40"><ClockIcon size={20}/></button>
    {menuOpen && <div role="dialog" aria-label="Schedule post" className="absolute bottom-14 right-0 z-30 w-[min(20rem,calc(100vw-3rem))] rounded-xl border border-line bg-card p-3 shadow-lg">
      <DateTimeField label="Goes out" value={scheduledIso??''} min={new Date(POST_CLOCK+60000).toISOString()} onChange={iso=>{setScheduleAt(dateTimeParts(iso,false));setError('')}}/>
      <p className="text-xs text-muted">{scheduledIso?formatUtc(scheduledIso):'Choose a date and time.'}</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={()=>setMenuOpen(false)} className="min-h-11 text-sm font-semibold text-accent">Done</button><button type="button" onClick={()=>{if(!editingScheduled)setMode('now');setMenuOpen(false)}} className="min-h-11 text-sm underline">{editingScheduled?'Keep schedule':'Remove schedule'}</button></div>
    </div>}

  </div>

  return <Sheet className="composer-sheet" title={editingScheduled ? "Edit scheduled post." : "New post."} wide onClose={onClose} returnFocus={returnFocus} footer={<div className="flex items-center justify-between gap-3"><span className="min-w-0 flex-1 text-xs text-muted">{kind==='thanks'?'Thanks send right away':scheduling?'Scheduled post':'Close keeps what you wrote'}</span>{action}</div>}>
    <div className="post-destinations" role="group" aria-label="Post in">
      <span className={label}>Post in</span><div className="no-scrollbar">
      {[{id:'',name:'Feed'},...myGroups].map(group=><button type="button" key={group.id} aria-pressed={groupId===group.id} onClick={()=>setGroupId(group.id)}>{group.name}</button>)}
      </div></div>
    {scheduling&&<section className="scheduled-card" aria-label="Scheduled post"><p className={label}><ClockIcon size={14}/> Scheduled</p><div className="scheduled-chips"><span>{scheduledIso?new Date(scheduledIso).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}):'Choose a date'}</span><span><ClockIcon size={16}/>{scheduledIso?new Date(scheduledIso).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}):'Choose a time'}</span></div><p>In this demo, open Scheduled posts in your menu and choose Post now to publish.</p></section>}

    <div className="composer-writing border-2 border-ink bg-card">
      <label htmlFor="composer-text" className="sr-only">Write your post</label>
      {gif && <GifPreview item={gif} onRemove={() => setGif(undefined)} />}
      <textarea id="composer-text" ref={box} value={text} rows={kind === 'none' ? 3 : 2} maxLength={limit} onChange={event => { setText(event.target.value); setError('') }}
        onKeyDown={event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); send() } }}
        placeholder={kind === 'thanks' ? 'Say thanks in your own words' : kind === 'challenge' ? 'What is the challenge?' : kind === 'poll' ? 'Ask your question' : question ? 'What do you want to ask?' : "What's on your mind?"}
        className="block w-full resize-none bg-transparent px-3 pb-1 pt-2.5 text-[15px] outline-none" />
      {photos.length + captures.length > 0 && <ul aria-label="Photos in this post" className="flex flex-wrap gap-1.5 px-3 pb-2">{photos.map((index, order) => <li key={index} style={{backgroundImage:`url(${publicAssetUrl(galleryArtwork[index % galleryArtwork.length])})`}} className="demo-art relative grid size-12 place-items-center bg-line-soft font-label text-[10px] text-muted">
        {order + 1}<button type="button" aria-label={`Remove photo ${order + 1}`} onClick={() => togglePhoto(index)} className="close-button absolute -right-1 -top-1 grid !size-5 place-items-center"><CloseIcon size={9} /></button></li>)}{captures.map((url,index)=><li key={url} className="relative size-12"><img src={url} alt={`Captured photo ${index+1}`} className="size-12 rounded-md object-cover"/><button type="button" aria-label={`Remove captured photo ${index+1}`} onClick={()=>setCaptures(list=>list.filter((_,i)=>i!==index))} className="close-button absolute -right-1 -top-1 !size-5"><CloseIcon size={10}/></button></li>)}</ul>}
      <div className="flex items-center gap-1 px-1.5 pb-1.5">
        <MediaPickerTrigger customerId={viewer.uid} onEmoji={insert} onOpen={() => { setMentionOpen(false); setMenuOpen(false) }} onSelect={item => { setGif(item); setError('') }} />
        <button type="button" aria-label="Open your photos (simulated)" onClick={() => {setNote('Pick from the recent photos below, or use Camera.')}} className="grid size-8 place-items-center text-muted hover:text-ink"><PhotoIcon size={18} /></button>
        <div ref={mentionRef} className="relative">
          <button type="button" aria-label="Mention someone" aria-expanded={mentionOpen} onClick={() => { setMentionOpen(open => !open); }} className="grid size-8 place-items-center text-muted hover:text-ink"><AtIcon size={18} /></button>
          {mentionOpen && <MentionPicker anchor={mentionRef} people={people} viewerUid={viewer.uid} onChoose={person=>{insert(`@${person.displayName} `);setMentionOpen(false)}}/>}
        </div>
        <span className="ml-auto pr-1.5 font-label text-[10px] tabular-nums text-muted">{text.length} / {limit}</span>
      </div>
    </div>

    <div role="group" aria-label="Add to your post" className="composer-types mt-3 flex gap-2">
      {(['thanks', 'challenge', 'poll'] as const).map(item => <button key={item} type="button" aria-pressed={kind === item} data-open={kind === item} onClick={() => choose(item)}
        className="key !px-3 font-label text-[11px] uppercase tracking-wider">{item==='thanks'?<HeartIcon size={17}/>:item==='challenge'?<ChallengeIcon size={19}/>:<PollIcon size={18}/>} {keyLabel[item]}</button>)}
      <button type="button" aria-pressed={kind === 'none' && question} data-open={kind === 'none' && question} onClick={() => { const next = !(kind === 'none' && question); setKind('none'); setQuestion(next); setError('') }}
        className="key !px-3 font-label text-[11px] uppercase tracking-wider"><QuestionIcon size={18}/> Question</button>
    </div>

    {kind === 'thanks' && <ThankPanel state={thanks} onChange={patch => { setThanks(current => ({ ...current, ...patch })); setError('') }} people={people} profiles={profiles} viewerUid={viewer.uid} held={held} />}
    {kind === 'challenge' && <ChallengePanel state={challenge} onChange={patch => { setChallenge(current => ({ ...current, ...patch })); setError('') }} endMin={endMin} isAdmin={isAdmin} items={items} />}
    {kind === 'poll' && <PollPanel state={poll} onChange={patch => { setPoll(current => ({ ...current, ...patch })); setError('') }} endMin={endMin} isAdmin={isAdmin} items={items} />}

    <section aria-label="Recent photos" className="mt-3">
      <p className={label}>Recent photos{photos.length + captures.length > 0 ? ` · ${photos.length + captures.length} picked` : ''}</p>
      <ul className="no-scrollbar mt-1.5 flex gap-2 overflow-x-auto pb-1">
        <li><button type="button" aria-label="Camera" disabled={photos.length+captures.length>=MAX_PHOTOS} onClick={() => camera.current?.click()} className="camera-tile !size-16"><CameraIcon size={24}/><span>Camera</span></button></li>
        {Array.from({ length: DEMO_PHOTOS }, (_, index) => { const order = photos.indexOf(index)
          return <li key={index}><button type="button" aria-pressed={order >= 0} aria-label={`Demo photo ${index + 1}${order >= 0 ? `, number ${order + 1}` : ''}`} onClick={() => togglePhoto(index)}
            style={{backgroundImage:`url(${publicAssetUrl(galleryArtwork[index % galleryArtwork.length])})`}} className={`demo-art relative grid size-16 place-items-center bg-line-soft font-label text-[10px] text-muted ${order >= 0 ? 'outline outline-[3px] outline-ink' : ''}`}>{index + 1}
            {order >= 0 && <span className="absolute right-0.5 top-0.5 grid size-5 place-items-center bg-action font-label text-[10px] text-on-action">{order + 1}</span>}</button></li> })}
      </ul>
      <p className="text-[11px] text-muted">Recent tiles use demo artwork. Camera photos stay in this local session.</p>
      {note && <p role="status" className="mt-1 text-xs font-semibold">{note}</p>}
    </section>
    <input ref={camera} type="file" accept="image/*" capture="environment" aria-label="Take a photo" hidden onChange={async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>5*1024*1024){setNote('Choose a JPEG, PNG, WebP or GIF up to 5MB.');return}try{const url=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file)});await new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=reject;image.src=url});setCaptures(list=>photos.length+list.length<MAX_PHOTOS?[...list,url]:list);setNote('Photo attached locally. Nothing is uploaded.')}catch{setNote('This photo could not be read. Try another image.')}}}/>

    {isAdmin && <AdminPanel state={admin} onChange={patch => setAdmin(current => ({ ...current, ...patch }))} items={items} plain={kind === 'none' || kind === 'challenge'} scheduling={scheduling} restricted={restricted}
      challenge={kind === 'challenge' ? challenge : null} onChallenge={patch => { setChallenge(current => ({ ...current, ...patch })); setError('') }} />}
    {error && <p role="alert" className="mt-3 bg-red/10 px-3 py-2 text-[13px] font-semibold text-red">{error}</p>}
  </Sheet>
}
