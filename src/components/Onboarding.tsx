import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Person, Profile, ShippingDetails } from '../types'
import ShippingForm from './ShippingForm'
import { cardColours, houseLean, pieceLabel, piecesDone, splitTags, tagCounts, tagSuggestions, welcomeCases, welcomeHouses, welcomePieces, welcomeSteps, welcomeTitle, welcomeTitles,
  type CardColour, type WelcomeCase, type WelcomePiece, type WelcomeProgress, type WelcomeStep, type WelcomeVersion, type WelcomeStepContent } from '../services/onboarding'
import { canSeeNewcomer } from '../services/permissions'
import ReleaseImage from './ReleaseImage'
import ItemIcon from './ItemIcon'
import Sheet from './Sheet'
import Avatar from './Avatar'
import XTeamerCard, { type XTeamerCardData } from './XTeamerCard'
import { CalendarIcon, CheckIcon, ChevronIcon, InboxIcon, LockIcon, PersonIcon, SlackIcon } from './icons'

const houseQuestions = ['What pulls you into a project?', 'How do you like to help a team?', 'What keeps you moving forward?']
const houseOptions = [['A challenge','A new idea','A tough problem','A chance to build together'],
  ['Make the first move','Connect people','Work out the details','Keep everyone moving'],
  ['Trying something new','Learning with others','Finding a better answer','Seeing what we can finish']]
const timeLabel = (at: string) => new Intl.DateTimeFormat('en',{ dateStyle:'medium',timeStyle:'short' }).format(new Date(at))

export function ReleaseReward({ title, description, onContinue, coin = false, image, eyebrow, children, share, continueLabel = 'Continue' }: {
  title:string; description?:string; onContinue():void; coin?:boolean; image?:string; eyebrow?:string; children?:ReactNode; continueLabel?:string
  share?:{ label:string; onShare():void }
}) {
  const id = useId()
  const key = useRef<HTMLButtonElement>(null)
  const shareKey = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const before = document.activeElement
    key.current?.focus({ preventScroll:true })
    return () => { if (before instanceof HTMLElement && before.getClientRects().length) before.focus({preventScroll:true}) }
  }, [])
  const kind = image ? 'anniversary' : coin ? 'arrival' : 'step'
  return <div className="release-reward-layer" data-reward={kind}><div role="dialog" aria-modal="true" aria-labelledby={id}
    className="release-reward" onKeyDown={e => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); return }
      if (e.key === 'Tab') {
        e.preventDefault()
        const next = e.target === key.current && shareKey.current ? shareKey.current : key.current
        next?.focus()
      }
    }}>
    {image && <ReleaseImage className="release-reward-pin" name={image}/>}
    {!coin && !image && <span className="release-reward-tick" aria-hidden="true">✓</span>}
    {eyebrow && <p className="fr-k reward-eyebrow">{eyebrow}</p>}
    <h2 id={id}>{title}</h2>{description && <p>{description}</p>}
    {children}
    <footer className="reward-actions">
      {share && <button ref={shareKey} type="button" className="fr-btn pri lg" onClick={share.onShare}>{share.label}</button>}
      <button ref={key} type="button" className={share ? 'fr-btn gh' : 'fr-btn pri lg'} onClick={onContinue}>{share ? 'Just keep it' : continueLabel}</button>
    </footer>
  </div></div>
}

const EyeIcon = ({size=11}:{size?:number}) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>
const MailIcon = ({size=17}:{size?:number}) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></svg>
const PlaceIcon = ({size=17}:{size?:number}) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>
const PhoneIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/></svg>
const PlayIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>
const PauseIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>
const Visibility = ({ priv=false }:{priv?:boolean}) => priv
  ? <span className="ob-vis priv"><LockIcon size={11}/>Only you and admins</span>
  : <span className="ob-vis pub"><EyeIcon/>Everyone at X-Team</span>

/** The card meter: one progress bar, the mini card glyph filling from the bottom and "Your card · n of N". */
function CardMeter({ done, total }: { done:number; total:number }) {
  const share = total ? Math.round(done / total * 100) : 0
  return <div className="ob-meter" role="progressbar" aria-label="Your card" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
    <span className="ob-pgm" aria-hidden="true"><i style={{height:share+'%'}}/></span>
    <div className="ob-meter-bar"><div className="ob-pgb" aria-hidden="true"><i style={{width:share+'%'}}/></div><div className="ob-pgl">Your card · {done} of {total}</div></div>
  </div>
}

function PieceChips({ pieces, done, current, version }: { pieces:WelcomePiece[]; done:(piece:WelcomePiece) => boolean; current?:WelcomePiece; version:WelcomeVersion }) {
  return <ul className="ob-pieces" aria-label="Card pieces">{pieces.map(piece => {
    const state = done(piece) ? 'done' : piece === current ? 'now' : 'next'
    return <li key={piece} className={`ob-pc ${state}`}>{state === 'done' && <CheckIcon size={12}/>}{pieceLabel(piece,version)}
      <span className="sr-only">{state === 'done' ? ', done' : state === 'now' ? ', current' : ''}</span></li>
  })}</ul>
}

function Switch({ label, checked, onChange, locked=false }: { label:string; checked:boolean; onChange?(value:boolean):void; locked?:boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={locked}
    className={`ob-sw ${locked ? 'lock' : checked ? 'on' : ''}`} onClick={() => onChange?.(!checked)}/>
}

function Chip({ label, count, on, onToggle }: { label:string; count?:number; on:boolean; onToggle():void }) {
  return <button type="button" className={`ob-chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onToggle}>
    {on && <CheckIcon size={13}/>}{label}{!on && count !== undefined && <span className="n">{count}</span>}</button>
}

function TagPicker({ id, label, selected, suggestions, onChange }: { id:string; label:string; selected:string[]; suggestions:[string,number][]; onChange(tags:string[]):void }) {
  const [adding,setAdding] = useState(false)
  const offered = suggestions.filter(([tag]) => !selected.includes(tag)).sort((a,b) => b[1]-a[1])
  return <div className="ob-panel ob-tags">
    <div className="ob-lab"><span className="ob-k" id={id}>{label}</span><span className="sp"/><Visibility/></div>
    <div className="ob-chips" role="group" aria-labelledby={id}>
      {selected.map(tag => <Chip key={tag} label={tag} on onToggle={() => onChange(selected.filter(value => value !== tag))}/>)}
      {offered.map(([tag,count]) => <Chip key={tag} label={tag} count={count} on={false} onToggle={() => onChange([...selected,tag])}/>)}
      {adding ? <input className="ob-chip-input" autoFocus aria-label={`Add to ${label}`} maxLength={30}
        onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); setAdding(false) }
          if (event.key !== 'Enter') return
          event.preventDefault()
          const value = event.currentTarget.value.trim()
          if (value && !selected.some(tag => tag.toLowerCase() === value.toLowerCase())) onChange([...selected,value])
          setAdding(false)
        }} onBlur={() => setAdding(false)}/> : <button type="button" className="ob-chip add" onClick={() => setAdding(true)}>+ Add</button>}
    </div>
  </div>
}

/** firstname.lastname@x-team.com, accents folded: Lucía Martín becomes lucia.martin. */
const workEmail = (name:string) => `${name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/ +/g,'.')}@x-team.com`
const photoTypes = ['image/png','image/jpeg','image/webp']

const localTime = (zone?:string) => {
  try { return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:zone}).format(new Date()) } catch { return '' }
}
function useLocalTime(zone?:string) {
  const [time,setTime] = useState(() => localTime(zone))
  useEffect(() => { const timer = setInterval(() => setTime(localTime(zone)),30_000); return () => clearInterval(timer) },[zone])
  return time
}
const monthYear = (date?:string) => date ? new Intl.DateTimeFormat('en',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date)) : undefined
const fullDate = (date?:string) => date ? new Intl.DateTimeFormat('en',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(date)) : ''

/** A details card. Edit turns the value into a field in place; Enter saves, Escape cancels. */
function FieldCard({ icon, label, value, priv=false, source, fixed=false, onSave }: {
  icon:ReactNode; label:string; value:string; priv?:boolean; source:string; fixed?:boolean; onSave?(value:string):string | null
}) {
  const [editing,setEditing] = useState(false)
  const [draft,setDraft] = useState(value)
  const [error,setError] = useState('')
  const editKey = useRef<HTMLButtonElement>(null)
  const id = useId()
  const save = () => {
    const next = draft.trim()
    if (!next) { setError(`${label} can’t be empty.`); return }
    const problem = onSave?.(next) ?? null
    if (problem) { setError(problem); return }
    setEditing(false); setError('')
    requestAnimationFrame(() => editKey.current?.focus())
  }
  const cancel = () => { setEditing(false); setDraft(value); setError(''); requestAnimationFrame(() => editKey.current?.focus()) }
  return <div className={`ob-fld ${editing ? 'editing' : ''}`}>
    <div className="rw"><span className="ob-hint">{icon}</span><span className="sp"/>
      {fixed ? <span className="ob-fixed"><LockIcon size={12}/>Fixed</span>
        : !editing && <button ref={editKey} type="button" className="ob-ed" aria-label={`Edit ${label}`} onClick={() => {setDraft(value);setEditing(true)}}>Edit</button>}</div>
    {editing ? <div className="ob-fld-edit">
      <label className="sr-only" htmlFor={id}>{label}</label>
      <input id={id} className="ob-inp" autoFocus value={draft} maxLength={80} aria-invalid={!!error} aria-describedby={error ? id + '-error' : undefined}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); save() } if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel() } }}/>
      {error && <p id={id + '-error'} role="alert" className="ob-photo-error">{error}</p>}
      <div className="ob-fld-keys"><button type="button" className="ob-btn pri sm" onClick={save}>Save</button><button type="button" className="ob-btn gh sm" onClick={cancel}>Cancel</button></div>
    </div> : <><b>{value || 'Not saved'}</b><Visibility priv={priv}/><span className="ob-src">{source}</span></>}
  </div>
}

const stepRewards: Record<string,{title:string;detail?:string}> = {
  consent:{ title:'Your card has a start', detail:'How we reach you is saved. Change it any time in Settings.' },
  identity:{ title:'Your name is on it' },
  private:{ title:'Your private details are checked', detail:'Only you, admins, Wizards and the Vault team see them.' },
  tags:{ title:'Your card got its tags' },
  house:{ title:'Your House is on your card' },
  card:{ title:'Your card is up', detail:'It goes in the feed as your hello.' },
}

export function Onboarding({ viewer, profile, progress, wizard, wizardProfile, preview, headStart, privateRows, shipping, onSaveShipping, onSavePersonalEmail, onChange, onFinish, onFeed, onBook, hello }: {
  viewer:Person; profile?:Profile; progress:WelcomeProgress; wizard?:Person; wizardProfile?:Profile; preview?:boolean; headStart?:{helps:string;into:string}; privateRows?:[string,string][]
  shipping?:ShippingDetails; onSaveShipping(details:ShippingDetails):string | null; onSavePersonalEmail(value:string):string | null
  onChange(progress:WelcomeProgress): void; onFinish():void; onFeed():void; onBook(at:string):void; hello?:WizardHello
}) {
  const [reward,setReward] = useState<WelcomeStep | 'booked' | 'done' | null>(null)
  const [houseAnswers,setHouseAnswers] = useState<number[]>([])
  const [question,setQuestion] = useState(0)
  const [skipQuestions,setSkipQuestions] = useState(false)
  const [selectedHouse,setSelectedHouse] = useState(progress.answers.house ?? '')
  const [contact,setContact] = useState({ slack:!!progress.answers.slack, weeklyEmail:!!progress.answers.weeklyEmail, calendar:!!progress.answers.calendar })
  const [helps,setHelps] = useState(() => splitTags(progress.answers.helps ?? profile?.helpsWith.join(', ')))
  const [into,setInto] = useState(() => splitTags(progress.answers.into ?? profile?.into.join(', ')))
  const [birthday,setBirthday] = useState(progress.answers.birthday ?? '')
  const [copyHeadStart,setCopyHeadStart] = useState(!!progress.answers.copyHeadStart)
  const [colour,setColour] = useState<CardColour>(progress.answers.cardColour ?? 'violet')
  const [announce,setAnnounce] = useState(!!progress.answers.announce)
  const [zoneChoice,setZoneChoice] = useState<'detected'|'other'>('detected')
  const [bookingOpener,setBookingOpener] = useState<HTMLElement | null>(null)
  const [slackNote,setSlackNote] = useState(false)
  const [photo,setPhoto] = useState(progress.answers.photo)
  const [photoError,setPhotoError] = useState('')
  const [shippingOpener,setShippingOpener] = useState<HTMLElement | null>(null)
  const role = progress.answers.role ?? profile?.roleTitle
  const city = progress.answers.city ?? (profile?.city && `${profile.city}${cityCountry[profile.city] ? ', '+cityCountry[profile.city] : ''}`)
  const setAnswer = (answers:WelcomeProgress['answers']) => onChange({...progress,answers:{...progress.answers,...answers}})
  const list = welcomeSteps(progress.version,progress.case)
  const pieces = welcomePieces(list)
  const [reviewStep,setReviewStep] = useState<WelcomeStep>()
  const current = list.find(step => !progress.completed.includes(step))
  const step = reviewStep ?? current
  const onWizard = !step
  const content = step && progress.version.content?.[step]
  const stepIndex = step ? list.indexOf(step) : list.length
  const arrival = step === 'arrival'
  const name = viewer.displayName.split(' ')[0]
  const wizardName = wizard?.displayName.split(' ')[0] ?? 'your Wizard'
  const wizardTime = useLocalTime(wizardProfile?.timeZone)
  const done = piecesDone(progress,list)
  const total = pieces.length
  const currentPiece: WelcomePiece | undefined = onWizard ? 'wizard' : step && step !== 'arrival' ? step : undefined
  const pieceDone = (piece:WelcomePiece) => piece === 'wizard' ? !!(progress.finished || progress.booking) : progress.completed.includes(piece) && piece !== currentPiece
  const lean = houseLean(houseAnswers)
  const house = selectedHouse || lean.suggested || ''
  const answered = houseAnswers.length >= houseQuestions.length
  const intoCount = into[0] ? tagCounts[into[0]] : undefined

  useEffect(() => {
    if (onWizard && !progress.metWizard && !progress.finished && !preview) onChange({...progress,metWizard:true})
  },[onWizard,progress,preview,onChange])

  const complete = (answers: WelcomeProgress['answers'] = {}) => {
    if (!step || reward) return
    if (reviewStep) {
      onChange({...progress,answers:{...progress.answers,...answers}})
      setReviewStep(undefined)
      return
    }
    onChange({...progress, completed:[...progress.completed,step],answers:{...progress.answers,...answers}})
    if (step !== 'arrival') setReward(step)
  }
  const finish = () => { if (!progress.finished) onFinish(); setReward('done') }
  const confirmReward = () => {
    if (reward === 'done') { setReward(null); onFeed(); return }
    if (reward === 'booked') { finish(); return }
    setReward(null)
  }

  // What the card shows at each step.
  const tagsKnown = progress.completed.includes('tags') || step === 'tags' || progress.case === 'xtu'
  const houseName = progress.answers.house ?? (progress.case === 'xtu' ? profile?.house : undefined)
  const cardData: XTeamerCardData = { uid:viewer.uid, photo, name:viewer.displayName, role:[role,city?.split(',')[0]].filter(Boolean).join(' · '),
    since:monthYear(profile?.xteamerSince), house:houseName, wizard:wizardName === 'your Wizard' ? null : wizardName, helps:helps[0] ?? null, into:into[0] ?? null }
  const cardFilled = { person:step !== 'consent', tags:tagsKnown, house:!!houseName, wizard:onWizard || !!progress.finished }
  const cardLit: ('tags'|'wizard')[] = step === 'tags' ? ['tags'] : onWizard ? ['wizard'] : []
  const caption = step === 'consent' ? 'Your card starts empty. Each step lights up a piece of it.'
    : step === 'identity' ? 'Your name, photo, role and city are on it now.'
    : step === 'private' ? 'Private details never go on your card.'
    : step === 'tags' ? 'Tags light up as you pick them.'
    : step === 'house' ? 'Your House goes in the top corner once you join.'
    : onWizard ? `${wizardName} is on your card. Book the call now or from the Feed later.` : ''
  const cardColumn = !arrival && <aside className="ob-cardcol" aria-label={step === 'card' ? 'Your card' : 'Your card, so far'}>
    {step !== 'card' && <span className="ob-k ob-kicker ob-cardcol-k">Your card, so far</span>}
    <XTeamerCard data={cardData} size={step === 'card' ? 'big' : 'std'} dim={step === 'consent'} colour={colour} filled={cardFilled} lit={cardLit}
      label={`Your X-Teamer card: ${cardFilled.person ? viewer.displayName : 'not filled in yet'}`}/>
    <PieceChips pieces={pieces} done={pieceDone} current={currentPiece} version={progress.version}/>
    {caption && <p className="ob-cardcap">{caption}</p>}
  </aside>

  const previousStep = list[(onWizard ? list.length : stepIndex) - 1]
  const back = !arrival && !!previousStep && previousStep !== 'arrival'
  const later = step === 'tags'
  const header = !arrival && <header className="ob-top">
    <span className="ob-brand" role="img" aria-label="NXTU"><ReleaseImage landing name="brand-x-mark-white" alt=""/><span aria-hidden="true">NXTU</span></span>
    {back ? <button type="button" className="ob-back" aria-label="Back" onClick={() => setReviewStep(previousStep)}><ChevronIcon size={16} style={{transform:'rotate(90deg)'}}/><span>Back</span></button> : <span className="ob-back-gap" aria-hidden="true"/>}
    <CardMeter done={done} total={total}/>
    <div className="ob-tools">{later && <button type="button" className="ob-later" onClick={() => complete()}>Later</button>}</div>
  </header>
  const kicker = (text:string) => <span className="ob-k ob-kicker">{text}</span>
  const title = (text:string) => <h1 className="ob-h">{content && content.headline || text}</h1>
  const lead = (text:string) => <p className="ob-lead">{content && content.text || text}</p>
  const primary = (label:string, onClick?:() => void, type:'button'|'submit' = 'button') =>
    <button type={type} className="ob-btn pri lg" onClick={onClick}>{content && content.button || label}</button>

  return <section className="ob" data-step={onWizard ? 'wizard' : step} data-arrival={arrival}>
    {arrival && <div className="ob-arrival">
      <div className="ob-arrival-brand" role="img" aria-label="NXTU"><ReleaseImage landing name="brand-x-mark-white" alt=""/><span aria-hidden="true">NXTU</span></div>
      <div className="ob-arrival-grid">
        <div className="ob-arrival-copy">
          <span className="ob-k ob-kicker">Day one · you’re in</span>
          <h1>{content && content.headline || `${name}, the crew’s been expecting you.`}</h1>
          <p>{content && content.text || 'X-Teamers all over the world, working, learning and playing together. This takes a few minutes. Nothing here is urgent.'}</p>
          <div className="ob-arrival-foot"><button type="button" className="ob-btn pri lg" onClick={() => complete()}>{content && content.button || 'Step in'}</button></div>
        </div>
        <div className="ob-arrival-art"><span className="ob-arrival-glow" aria-hidden="true"/><ReleaseImage name={content && content.picture || 'character-the-watchman'} alt="The Watchman" priority/></div>
      </div>
    </div>}
    {header}
    {!arrival && <div className="ob-grid">
      <div className="ob-main">

        {step === 'consent' && <>
          {kicker('Notice')}{title('Before we start')}
          {lead('What NXTU keeps about you, and how we reach you. One screen, then it’s done.')}
          <div className="ob-two">
            <div className="ob-panel"><span className="ob-k">What NXTU keeps</span><div className="ob-rows">
              <div className="ob-fr"><span className="ico"><PersonIcon size={17}/></span><div><b>Name, photo, role and city</b><small>From your X-Team account. Everyone at X-Team sees them.</small></div></div>
              <div className="ob-fr"><span className="ico"><EyeIcon size={17}/></span><div><b>What you add</b><small>Tags, highlights and posts. You can hide or delete them.</small></div></div>
              <div className="ob-fr"><span className="ico"><LockIcon size={17}/></span><div><b>Private details</b><small>Address, phone and tax ID. Only you, admins, Wizards and the Vault team see them.</small></div></div>
            </div></div>
            <div className="ob-panel"><span className="ob-k">How we reach you</span><span className="ob-panel-note">All off until you turn them on.</span><div className="ob-rows">
              <div className="ob-fr"><span className="ico"><InboxIcon size={17}/></span><div><b>Inbox</b><small>Replies, thanks and invites. Always on.</small></div><Switch label="Inbox" checked locked/></div>
              <div className="ob-fr"><span className="ico"><SlackIcon size={17}/></span><div><b>Slack DMs</b><small>Replies, mentions and thanks.</small></div><Switch label="Slack DMs" checked={contact.slack} onChange={slack => setContact({...contact,slack})}/></div>
              <div className="ob-fr"><span className="ico"><MailIcon/></span><div><b>Weekly email</b><small>What you missed, once a week.</small></div><Switch label="Weekly email" checked={contact.weeklyEmail} onChange={weeklyEmail => setContact({...contact,weeklyEmail})}/></div>
              <div className="ob-fr"><span className="ico"><CalendarIcon size={17}/></span><div><b>Google Calendar</b><small>Events you say I’m in to.</small></div><Switch label="Google Calendar" checked={contact.calendar} onChange={calendar => setContact({...contact,calendar})}/></div>
            </div></div>
          </div>
          <div className="ob-foot">{primary('Got it',() => complete({...contact,noticeAt:new Date().toISOString()}))}
            <span className="ob-note"><a href="#privacy" onClick={event => event.preventDefault()}>Full privacy notice</a> · Change it all in Settings. Choices are saved with the date.</span></div>
        </>}

        {step === 'identity' && <>
          {kicker(progress.case === 'xtu' ? 'Coming from XTU' : progress.case === 'hired' ? 'From your candidate page' : 'Details')}
          {title(progress.case === 'xtu' ? `Welcome back, ${name}` : progress.case === 'hired' ? `You made it, ${name}` : 'Is this you?')}
          {lead(progress.case === 'xtu' ? 'You don’t need to start over. This came with you from XTU. Check it’s right.' : progress.case === 'hired' ? 'You told us some of this while applying. Check it, then we’ll ask for the rest.' : 'We filled in what we already know. Fix anything that’s off.')}
          <div className="ob-photo-row">{photo ? <ReleaseImage name={photo} alt="" className="ob-photo ob-photo-upload"/> : <Avatar uid={viewer.uid} name={viewer.displayName} size={64} className="ob-photo"/>}
            <div className="ob-photo-name"><b>{viewer.displayName}</b><div><Visibility/></div></div>
            <label className="ob-btn gh sm ob-photo-key">Change photo<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" aria-describedby="ob-photo-note" onChange={event => {
              const file = event.target.files?.[0]; event.target.value = ''
              if (!file) return
              if (!photoTypes.includes(file.type) || file.size > 1_000_000) { setPhotoError('Choose a PNG, JPEG or WebP under 1 MB.'); return }
              const reader = new FileReader()
              reader.onload = () => { const value = String(reader.result); setPhoto(value); setPhotoError(''); onChange({...progress,answers:{...progress.answers,photo:value}}) }
              reader.readAsDataURL(file)
            }}/></label></div>
          <p id="ob-photo-note" className={photoError ? 'ob-photo-error' : 'sr-only'} role={photoError ? 'alert' : undefined}>{photoError || 'PNG, JPEG or WebP under 1 MB.'}</p>
          <div className="ob-fields">
            <FieldCard icon={<PersonIcon size={16}/>} label="Role" value={role ?? ''} source="From the HR record" onSave={value => {setAnswer({role:value});return null}}/>
            <FieldCard icon={<PlaceIcon size={16}/>} label="City" value={city ?? ''} source="From the HR record" onSave={value => {setAnswer({city:value});return null}}/>
            <FieldCard icon={<CalendarIcon size={16}/>} label="X-Teamer since" value={`X-Teamer since ${fullDate(profile?.xteamerSince)}`} source={progress.case === 'xtu' ? 'Moved over from XTU' : 'From the HR record'} fixed/>
            <FieldCard icon={<MailIcon size={16}/>} label="Work email" value={workEmail(viewer.displayName)} priv source="From your X-Team account" fixed/>
          </div>
          {!profile?.timeZone && <div className="ob-miss"><div className="rw"><b>Missing: your time zone</b><span className="sp"/><span className="ob-hint">So people know when to ping you</span></div>
            <div className="ob-chips">
              <button type="button" className={`ob-chip ${zoneChoice === 'detected' ? 'on' : ''}`} aria-pressed={zoneChoice === 'detected'} onClick={() => setZoneChoice('detected')}>{Intl.DateTimeFormat().resolvedOptions().timeZone}</button>
              <button type="button" className={`ob-chip ${zoneChoice === 'other' ? 'on' : ''}`} aria-pressed={zoneChoice === 'other'} onClick={() => setZoneChoice('other')}>Other</button>
            </div></div>}
          <div className="ob-foot">{primary(progress.case === 'xtu' ? 'All good' : 'That’s me',() => complete(!profile?.timeZone && zoneChoice === 'detected' ? {timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone} : {}))}</div>
        </>}

        {step === 'private' && <>
          {kicker('Coming from XTU')}{title('Your private details')}
          {lead('These came over from XTU too. Check they’re still right: Wizards use them to send you packages.')}
          <div className="ob-fields ob-private">{privateRows?.map(([label,value]) => label === 'Personal email'
            ? <FieldCard key={label} icon={<MailIcon size={16}/>} label={label} value={value === 'Not saved' ? '' : value} priv source="Moved over from XTU" onSave={onSavePersonalEmail}/>
            : <div className="ob-fld" key={label}><div className="rw"><span className="ob-hint">{label === 'Phone' ? <PhoneIcon/> : label === 'Tax ID' ? <LockIcon size={16}/> : <PlaceIcon size={16}/>}</span><span className="sp"/>
                <button type="button" className="ob-ed" aria-label={`Edit ${label}`} onClick={event => setShippingOpener(event.currentTarget)}>Edit</button></div>
              <b>{value}</b><span className="ob-src">{label} · moved over from XTU</span></div>)}</div>
          <div className="ob-panel">
            <p className="ob-vis priv ob-private-note"><LockIcon size={11}/>Only you, admins, Wizards and the Vault team see these.</p></div>
          {shippingOpener && <Sheet title="Your private details" returnFocus={shippingOpener} onClose={() => setShippingOpener(null)} className="release-sheet ob-shipping">
            <ShippingForm saved={shipping} onCancel={() => setShippingOpener(null)} onSave={details => { const error = onSaveShipping(details); if (!error) setShippingOpener(null); return error }}/>
          </Sheet>}
          <div className="ob-stays"><b>What we didn’t bring</b><p>Payment details, rates, invoices and nationality. They stay in XHQ.</p></div>
          <div className="ob-foot">{primary('All good',() => complete())}</div>
        </>}

        {step === 'tags' && <form onSubmit={event => {event.preventDefault();complete({helps:helps.join(', '),into:into.join(', '),birthday:birthday.trim(),copyHeadStart})}}>
          {kicker('Tags')}{title('Make your mark')}
          {lead('So the right people find you. Tags other X-Teamers use come first.')}
          {progress.case === 'hired' && headStart && <div className="ob-panel ob-headstart"><div className="ob-fr"><div><b>Use the card I started during recruiting</b><small>Helps with {headStart.helps}. Into {headStart.into}.</small></div>
            <Switch label="Use the card I started during recruiting" checked={copyHeadStart} onChange={value => {setCopyHeadStart(value);if (value) {setHelps(splitTags(headStart.helps));setInto(splitTags(headStart.into))}}}/></div></div>}
          <TagPicker id="ob-helps" label="You help with" selected={helps} suggestions={tagSuggestions.helps} onChange={setHelps}/>
          <TagPicker id="ob-into" label="You’re into" selected={into} suggestions={tagSuggestions.into} onChange={setInto}/>
          <div className="ob-panel ob-birthday"><div className="ob-lab"><label className="ob-k" htmlFor="ob-bday">Birthday</label><span className="sp"/><span className="ob-vis">Optional</span></div>
            <div className="ob-bday-row"><input id="ob-bday" className="ob-inp" value={birthday} onChange={event => setBirthday(event.target.value)} maxLength={20} autoComplete="off" placeholder="Day and month, like 14 March" aria-describedby="ob-bday-note"/>
              <span id="ob-bday-note" className="ob-hint">Only for a birthday post. No year.</span></div></div>
          <div className="ob-foot">{primary('Find my House',undefined,'submit')}{into[0] && intoCount !== undefined && <span className="ob-note">{intoCount} people are into {into[0]} too.</span>}</div>
        </form>}

        {step === 'house' && <div data-picking={answered || skipQuestions}>
          {kicker('House')}{title('Find your House')}
          {lead('Your team for games, Arena seasons and XForest. Answer three quick questions, or just pick one.')}
          <div className="ob-qc">
            <div className="rw"><span className="ob-k ob-qnum">Question {question+1} of {houseQuestions.length}</span><span className="sp"/>
              <div className="ob-qdots" aria-hidden="true">{houseQuestions.map((_,index) => <i key={index} className={index < houseAnswers.length && index !== question ? 'done' : index === question ? 'on' : ''}/>)}</div></div>
            <b className="ob-q" id="ob-question">{houseQuestions[question]}</b>
            <div className="ob-qg" role="group" aria-labelledby="ob-question">{houseOptions[question].map((label,index) =>
              <button type="button" key={label} className={`ob-qo ${houseAnswers[question] === index ? 'on' : ''}`} aria-pressed={houseAnswers[question] === index}
                onClick={() => {
                  const next = [...houseAnswers.slice(0,question),index]
                  setHouseAnswers(next); setSelectedHouse('')
                  if (question < houseQuestions.length-1) setQuestion(question+1)
                }}>{label}</button>)}</div>
          </div>
          <div className="ob-houses-head rw"><span className="ob-k">The four Houses</span><span className="sp"/>{lean.suggested && <span className="ob-leaning">Leaning {lean.suggested}. Pick any.</span>}</div>
          <div className="ob-hgrid">{welcomeHouses.map((row,index) => {
            const on = house === row.name
            return <button type="button" key={row.name} className={`ob-hp ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setSelectedHouse(row.name)}>
              {lean.suggested === row.name && <span className="sug">Suggested</span>}
              {on && <span className="tick" aria-hidden="true"><CheckIcon size={14}/></span>}
              <ReleaseImage landing name={'house-' + row.name.toLowerCase()} alt=""/>
              <b>{row.name}</b><small className="ln">{row.motto}</small><small>{row.members} X-Teamers</small>
              <span className="ob-lean" aria-hidden="true"><i style={{width:Math.round(lean.counts[index]/houseQuestions.length*100)+'%'}}/></span>
            </button>})}</div>
          <div className="ob-foot">
            <button type="button" className="ob-btn pri lg ob-join" disabled={!house} onClick={() => house && complete({house})}>{content && content.button || (house ? `Join ${house}` : 'Pick a House')}</button>
            {!answered && !skipQuestions && <button type="button" className="ob-btn gh lg ob-skipq" onClick={() => setSkipQuestions(true)}>Skip the questions</button>}
            <span className="ob-note">Want to switch later? An admin can do it, usually between seasons.</span></div>
        </div>}

        {step === 'card' && <>
          {kicker('Your X-Teamer card')}{title('This is you.')}
          <div className="ob-card-inline"><XTeamerCard data={cardData} colour={colour} filled={cardFilled}/></div>
          {lead('Your card goes up in the feed as your hello. Everyone at X-Team sees it.')}
          <div className="ob-panel ob-card-panel">
            <span className="ob-k" id="ob-colour">Card colour</span>
            <div className="ob-sws" role="group" aria-labelledby="ob-colour">{(Object.entries(cardColours) as [CardColour,string][]).map(([key,hex]) =>
              <button type="button" key={key} className={colour === key ? 'on' : ''} style={{background:hex}} aria-label={key[0].toUpperCase()+key.slice(1)} aria-pressed={colour === key} onClick={() => setColour(key)}/>)}</div>
            <div className="ob-fr ob-xhq"><span className="ico"><SlackIcon size={17}/></span><div><b>Also post it in #xhq</b><small>Links back to your post in NXTU. Off unless you turn it on.</small></div>
              <Switch label="Also post it in #xhq" checked={announce} onChange={setAnnounce}/></div>
          </div>
          <div className="ob-foot">{primary('Share my card',() => complete({announce,cardColour:colour}))}</div>
        </>}

        {step?.startsWith('custom-') && <>
          {title('New step')}
          {content && content.picture && <ReleaseImage className="ob-custom-picture" name={content.picture} alt=""/>}
          {content && content.text && <p className="ob-lead">{content.text}</p>}
          <div className="ob-foot"><button type="button" className="ob-btn pri lg" onClick={() => complete()}>{content && content.button || 'Continue'}</button></div>
        </>}

        {onWizard && <>
          {kicker('Your person here')}
          <h1 className="ob-h">Meet {wizardName}, your Wizard</h1>
          {wizard && <div className="ob-wizard-row"><Avatar uid={wizard.uid} name={wizard.displayName} size={76} className="ob-wizard-photo"/>
            <div><b>{wizard.displayName}</b><div className="ob-wizard-meta">Wizard · {wizardProfile?.city}{wizardTime && ` · ${wizardTime} there`}</div></div></div>}
          <p className="ob-quote">“Questions about X-Team, a milestone to celebrate, or just a weird week: come to me first.”</p>
          <div className={`ob-wizard-boxes ${hello ? '' : 'no-hello'}`}>
            {hello && <WizardVoice hello={hello} wizardName={wizardName}/>}
            <div className="ob-stays"><b>{wizardName} helps with</b><p>Your first weeks, Unleash, events, who to ask about what.</p></div>
          </div>
          <div className="ob-foot ob-wizard-foot">
            {progress.booking
              ? <button type="button" className="ob-btn pri lg" onClick={finish}>Continue</button>
              : <button type="button" className="ob-btn pri lg" onClick={event => setBookingOpener(event.currentTarget)}><CalendarIcon size={17}/>Book your call with {wizardName}</button>}
            <button type="button" className="ob-btn gh lg" onClick={() => setSlackNote(true)}><SlackIcon size={16}/>Message {wizardName} on Slack</button>
            {!progress.booking && <button type="button" className="ob-later" onClick={preview ? onFeed : finish}>{preview ? 'Back to Onboarding editor' : 'I’ll book it later'}</button>}
          </div>
          <p aria-live="polite" className="ob-slack-note">{slackNote ? 'Simulated in the prototype. Nothing is sent.' : ''}</p>
          <p className="ob-hint ob-wizard-hint">{progress.booking ? `Booked for ${timeLabel(progress.booking)}. It’s in both Google Calendars, with a Meet link.` : 'The call goes into both Google Calendars, with a Meet link. No rush: it stays in your first steps.'}</p>
        </>}
      </div>
      {cardColumn}
    </div>}

    {bookingOpener && wizard && <WizardBooking wizard={wizard} wizardProfile={wizardProfile} viewer={viewer} viewerZone={profile?.timeZone} opener={bookingOpener}
      onClose={() => setBookingOpener(null)} onBook={at => {setBookingOpener(null);onBook(at);if (!preview) setReward('booked')}}/>}

    {reward && <ReleaseReward
      title={reward === 'done' ? `You’re in, ${name}` : reward === 'booked' ? 'Call booked' : progress.version.content?.[reward]?.headline || stepRewards[reward]?.title || welcomeTitle(reward)}
      eyebrow={reward === 'done' ? `All ${total} done` : `Step ${reward === 'booked' ? total : done} of ${total} done`}
      description={reward === 'tags' ? `${[...helps,...into].join(', ')}.${intoCount !== undefined ? ` ${intoCount} people are into the same things.` : ''}`
        : reward === 'house' ? `House ${progress.answers.house ?? house}. ${welcomeHouses.find(row => row.name === (progress.answers.house ?? house))?.motto ?? ''}.`
        : reward === 'identity' ? cardData.role
        : reward === 'booked' ? `Your card got its Wizard stamp. ${wizardName} got the invite too.`
        : reward !== 'done' ? stepRewards[reward]?.detail : undefined}
      coin={reward === 'done'} onContinue={confirmReward} continueLabel={reward === 'done' ? (preview ? 'Back to Onboarding editor' : 'Go to NXTU') : 'Continue'}>
      {reward === 'done' ? <div className="reward-content">
        <div className="ob-reward-card"><XTeamerCard data={cardData} colour={progress.answers.cardColour ?? colour} filled={{person:true,tags:true,house:!!houseName,wizard:true}}/></div>
        <div className="release-card reward-profile"><ReleaseImage width={36} name="badge-ready" alt=""/><div><strong>Achievement: Arrived</strong><p>Your first one. It starts your Story.</p></div></div>
        <div className="release-card reward-profile"><span className="release-reward-coin"><ItemIcon icon="preset:coin" still size={36}/></span><div><strong>+{progress.version.reward} X-Coins welcome</strong><p>First line in your history.</p></div></div>
      </div> : <div className="ob-reward-progress">
        <PieceChips pieces={pieces} done={piece => piece === 'wizard' ? reward === 'booked' : progress.completed.includes(piece)} version={progress.version}/>
        <CardMeter done={reward === 'booked' ? total : done} total={total}/>
      </div>}
    </ReleaseReward>}
  </section>
}

const cityCountry: Record<string,string> = { Montevideo:'Uruguay', 'Porto Alegre':'Brazil', Madrid:'Spain', Lagos:'Nigeria', Bogotá:'Colombia', Accra:'Ghana', Pune:'India', Lisbon:'Portugal', 'Buenos Aires':'Argentina', Medellín:'Colombia' }

/** The Wizard's voice hello. Plays the real recording; with only text, shows the text. */
function WizardVoice({ hello, wizardName }: { hello:WizardHello; wizardName:string }) {
  const [url,setUrl] = useState<string>()
  const [playing,setPlaying] = useState(false)
  const [played,setPlayed] = useState(0)
  const [duration,setDuration] = useState(0)
  const [showText,setShowText] = useState(!hello.audio)
  const audio = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    if (!hello.audio) return
    const source = URL.createObjectURL(hello.audio)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  },[hello.audio])
  const bars = [6,10,15,8,17,12,5,9,16,11,7,14,18,9,6,12,15,8,10,5,13,16,9,6,11,15,7,10,13,8,5,12,9,6,14,10,7,12]
  const seconds = Math.round(duration)
  return <div className={`ob-voice ${url ? '' : 'text-only'}`}>
    {url && <><button type="button" className="pl" aria-label={playing ? `Pause ${wizardName}’s hello` : `Play ${wizardName}’s hello`}
      onClick={() => { const node = audio.current; if (!node) return; if (node.paused) void node.play(); else node.pause() }}>{playing ? <PauseIcon/> : <PlayIcon/>}</button>
      <audio ref={audio} src={url} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => {setPlaying(false);setPlayed(1)}}
        onLoadedMetadata={event => Number.isFinite(event.currentTarget.duration) && setDuration(event.currentTarget.duration)}
        onTimeUpdate={event => setPlayed(event.currentTarget.duration ? event.currentTarget.currentTime / event.currentTarget.duration : 0)}/></>}
    <div className="ob-voice-body">
      <b>A hello from {wizardName}, your Wizard</b>
      {url && <div className="wv" aria-hidden="true">{bars.map((height,index) => <i key={index} className={index / bars.length < played ? 'on' : ''} style={{height}}/>)}</div>}
      {showText ? <p className="ob-voice-text">{hello.text}</p>
        : <div className="ob-hint ob-voice-meta">{seconds ? `0:${String(seconds).padStart(2,'0')} · ` : ''}recorded for you · <button type="button" className="ob-link" onClick={() => setShowText(true)}>Read it</button></div>}
    </div>
  </div>
}

/** Book the onboarding call: pick a time from the Wizard's free times, then confirm. */
export function WizardBooking({ wizard, wizardProfile, viewer, viewerZone, opener, onClose, onBook }: {
  wizard:Person; wizardProfile?:Profile; viewer:Person; viewerZone?:string; opener:HTMLElement | null; onClose():void; onBook(at:string):void
}) {
  const wizardName = wizard.displayName.split(' ')[0]
  const days = useMemo(() => {
    const out:Date[] = []
    const day = new Date(); day.setHours(0,0,0,0)
    while (out.length < 5) { day.setDate(day.getDate()+1); if (day.getDay() % 6) out.push(new Date(day)) }
    return out
  },[])
  const times = ['09:00','10:00','11:30','14:00','15:30','16:00']
  const [dayIndex,setDayIndex] = useState(0)
  const [time,setTime] = useState<string>()
  const [confirming,setConfirming] = useState(false)
  const [note,setNote] = useState('')
  const at = (() => { if (!time) return undefined; const value = new Date(days[dayIndex]); const [h,m] = time.split(':').map(Number); value.setHours(h,m,0,0); return value })()
  const dayLabel = (date:Date) => new Intl.DateTimeFormat('en',{weekday:'short',month:'short',day:'numeric'}).format(date)
  const zoneCity = viewerZone?.split('/').at(-1)?.replace(/_/g,' ')
  const theirTime = at && wizardProfile?.timeZone ? new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:wizardProfile.timeZone}).format(at) : ''
  return <Sheet title={confirming ? 'Book it?' : `Book your call with ${wizardName}`} returnFocus={opener} onClose={onClose} className="release-sheet ob-booking">
    {!confirming ? <div className="ob-booking-body">
      <p className="ob-hint">30 minutes on Google Meet. Times in your time zone{zoneCity ? `, ${zoneCity}` : ''}.</p>
      <div className="ob-days" role="group" aria-label="Day">{days.map((day,index) => <button type="button" key={day.toISOString()} aria-pressed={index === dayIndex} className={index === dayIndex ? 'on' : ''}
        onClick={() => {setDayIndex(index);setTime(undefined)}}><small>{new Intl.DateTimeFormat('en',{weekday:'short'}).format(day)}</small><b>{day.getDate()}</b></button>)}</div>
      <div className="ob-times" role="group" aria-label="Time">{times.map(value => <button type="button" key={value} aria-pressed={time === value} className={time === value ? 'on' : ''} onClick={() => setTime(value)}>{value}</button>)}</div>
      <p className="ob-hint">These are the times {wizardName}’s calendar is free. NXTU sees free or busy, never what’s in his calendar.</p>
      <button type="button" className="ob-btn pri lg ob-wide" disabled={!at} onClick={() => setConfirming(true)}>{at ? `${dayLabel(at)} · ${time}` : 'Pick a time'}</button>
    </div> : <div className="ob-booking-body">
      <div className="ob-rows ob-booking-summary">
        <div className="ob-fr"><span className="ico"><CalendarIcon size={17}/></span><div><b>{at && dayLabel(at)} · {time} to {at && new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'}).format(new Date(at.getTime()+30*60_000))}</b><small>Your time.{theirTime && ` ${theirTime} for ${wizardName}${wizardProfile?.city ? ` in ${wizardProfile.city}` : ''}.`}</small></div></div>
        <div className="ob-fr"><span className="ico"><PlayIcon/></span><div><b>Google Meet</b><small>The link is created with the invite.</small></div></div>
        <div className="ob-fr"><span className="ico"><PersonIcon size={17}/></span><div><b>In both calendars</b><small>{workEmail(viewer.displayName)} and {workEmail(wizard.displayName)}</small></div></div>
      </div>
      <label className="ob-k" htmlFor="ob-booking-note">A note for {wizardName} (optional)</label>
      <textarea id="ob-booking-note" className="ob-inp ob-textarea" maxLength={300} value={note} onChange={event => setNote(event.target.value)} placeholder="Anything you want to cover?"/>
      <div className="ob-booking-actions"><button type="button" className="ob-btn gh lg" onClick={() => setConfirming(false)}>Change time</button>
        <button type="button" className="ob-btn pri lg" onClick={() => at && onBook(at.toISOString())}>Book the call</button></div>
    </div>}
  </Sheet>
}

export interface WizardHello { text:string; audio?:Blob }

function WizardHelloForm({ initial,onSave }: {initial?:WizardHello;onSave(value:WizardHello):void}) {
  const [audio,setAudio] = useState(initial?.audio)
  const [audioUrl,setAudioUrl] = useState<string>()
  const [working,setWorking] = useState(false)
  const [error,setError] = useState('')
  const active = useRef<{recorder:MediaRecorder;stream:MediaStream;timer:ReturnType<typeof setTimeout>} | null>(null)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const session = active.current
      if (!session) return
      clearTimeout(session.timer)
      session.stream.getTracks().forEach(track => track.stop())
    }
  },[])
  useEffect(() => {
    if (!audio) return
    const url = URL.createObjectURL(audio)
    setAudioUrl(url)
    return () => URL.revokeObjectURL(url)
  },[audio])
  const start = async () => {
    if (working || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('A microphone is unavailable. You can save the text version.');return
    }
    setWorking(true);setError('')
    let stream:MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true})
      if (!mounted.current) {stream.getTracks().forEach(track => track.stop());return}
      const recorder = new MediaRecorder(stream)
      const chunks:Blob[] = []
      recorder.ondataavailable = event => {if (event.data.size) chunks.push(event.data)}
      recorder.onstop = () => {
        stream?.getTracks().forEach(track => track.stop())
        if (active.current) clearTimeout(active.current.timer)
        active.current = null
        if (mounted.current) {if (chunks.length) setAudio(new Blob(chunks,{type:recorder.mimeType}));setWorking(false)}
      }
      recorder.start()
      active.current = {recorder,stream,timer:setTimeout(() => recorder.stop(),30_000)}
    } catch {
      stream?.getTracks().forEach(track => track.stop())
      if (mounted.current) {setWorking(false);setError('The microphone couldn’t start. You can save the text version.')}
    }
  }
  return <form className="release-form" onSubmit={e => {
    e.preventDefault();const text=String(new FormData(e.currentTarget).get('hello')).trim()
    if (text && !working) onSave({text,audio})
  }}>
    <button type="button" className="tactile-black" onClick={() => active.current ? active.current.recorder.state === 'recording' && active.current.recorder.stop() : void start()}>{working ? 'Stop recording' : 'Record up to 30 seconds'}</button>
    {audioUrl && <audio src={audioUrl} controls preload="metadata"/>}
    {error && <p role="alert">{error}</p>}
    <label>Text version<textarea name="hello" className="release-field" required maxLength={400} defaultValue={initial?.text}/></label>
    <button className="tactile-purple" type="submit" disabled={working}>Save hello</button>
  </form>
}

export function WizardNewcomers({ actor, people, records, greetings, onHello, onProfile }: {
  actor:Person; people:Person[]; records:Record<string, WelcomeProgress>; greetings:Record<string,WizardHello>
  onHello(uid:string,value:WizardHello):void;onProfile(uid:string,opener:HTMLElement):void
}) {
  const [editing,setEditing] = useState<{uid:string;opener:HTMLElement} | null>(null)
  const rows = Object.entries(records).filter(([,record]) => canSeeNewcomer(actor,record.wizardUid))
  return <section className="release-layout"><div><span className="release-tag pu">Wizard</span><div className="release-heading"><h1>Joining this week</h1></div></div>
    <ul className="release-list">{rows.map(([uid,record]) => {const person=people.find(person => person.uid===uid);return person && <li key={uid} className="release-card achievement-row">
      <Avatar uid={uid} name={person.displayName} size={40}/><div><button className="release-link" onClick={e => onProfile(uid,e.currentTarget)}>{person.displayName}</button>
        <p>{welcomeCases[record.case]} · {record.completed.length} steps done</p><p className={record.booking ? 'text-green' : 'fr-waiting'}>{record.booking ? 'Call booked' : 'Call not booked'}</p></div>
      <button type="button" className="fr-btn gh sm" onClick={e => setEditing({uid,opener:e.currentTarget})}>{greetings[uid] ? 'Edit hello' : 'Record a hello'} <span aria-hidden="true">›</span></button>
    </li>})}</ul>{!rows.length && <p className="release-card release-empty">Your assigned newcomers will appear here.</p>}
        {editing && <Sheet className="release-sheet wizard-record-sheet" title={`A hello for ${people.find(person => person.uid===editing.uid)?.displayName.split(' ')[0] ?? 'your newcomer'}`} returnFocus={editing.opener} onClose={() => setEditing(null)}>
      <WizardHelloForm initial={greetings[editing.uid]} onSave={value => {onHello(editing.uid,value);setEditing(null)}}/>
    </Sheet>}
  </section>
}

export function WelcomeEditor({ version, history, onPublish, onPreview }: {
  version:WelcomeVersion; history:WelcomeVersion[]; onPublish(steps:WelcomeStep[],reward:number,content:WelcomeVersion['content']):void; onPreview(source:WelcomeCase,steps:WelcomeStep[],reward:number,content:WelcomeVersion['content']):void
}) {
  const [steps,setSteps] = useState(version.steps)
  const [reward,setReward] = useState(version.reward)
  const [source,setSource] = useState<WelcomeCase>('new')
  const [historyOpen,setHistoryOpen] = useState(false)
  const [selected,setSelected] = useState<WelcomeStep>(steps[0] ?? 'arrival')
  const [content,setContent] = useState(version.content ?? {})
  const draft = content[selected] ?? {}
  const dirty = reward !== version.reward || steps.join() !== version.steps.join() || JSON.stringify(content) !== JSON.stringify(version.content ?? {})
  const editable = Object.keys(welcomeTitles) as WelcomeStep[]
  return <section className="release-layout"><div className="release-heading"><h1>Onboarding</h1><span className="release-tag ok">Live · version {version.id}</span>
    {dirty && <span className="release-tag gold">Draft changes</span>}
    <div className="report-actions ml-auto"><button className="fr-btn gh sm" onClick={() => setHistoryOpen(value => !value)}>See history</button>
      <button className="fr-btn pri sm" disabled={!steps.length || !dirty} onClick={() => onPublish(steps,reward,content)}>Publish changes</button></div></div>
    {historyOpen && <ul className="release-list">{history.map(row => <li className="release-card story-quote" key={row.id}>Version {row.id} · {row.steps.length} steps · {row.reward} X-Coins</li>)}</ul>}
    <div className="release-tabs" aria-label="Preview as"><span className="fr-k">Preview as</span>{(Object.entries(welcomeCases) as [WelcomeCase,string][]).map(([id,label]) => <button type="button" key={id} aria-pressed={id === source} onClick={() => setSource(id)}>{label}</button>)}</div>
    <div className="welcome-editor-grid">
      <section className="release-card settings-block"><h2>Steps</h2><ol className="release-list">{steps.map((step,index) => <li key={step}>
        <button type="button" className="welcome-editor-step" aria-pressed={selected === step} onClick={() => setSelected(step)}><span>{String(index+1).padStart(2,'0')}</span><strong>{content[step]?.headline || welcomeTitle(step)}</strong>
        <small>{step === 'private' ? 'From XTU' : step === 'house' || step === 'tags' ? 'New and hired' : 'Everyone'}</small>
        {['arrival','consent'].includes(step) && <span className="release-tag pu">Suggested</span>}</button>
      </li>)}</ol>
      <details className="mt-2"><summary className="fr-btn gh sm">+ Add a step</summary>
        <button type="button" className="release-picker-row" onClick={() => {
          const step:WelcomeStep = `custom-${crypto.randomUUID()}`
          setSteps([...steps,step]);setSelected(step)
        }}>New step</button>
        {editable.filter(step => !steps.includes(step)).map(step => <button type="button" key={step} className="release-picker-row" onClick={() => {setSteps([...steps,step]);setSelected(step)}}>{welcomeTitle(step)}</button>)}</details>
      </section>
      <section className="release-card settings-block"><h2>{welcomeTitle(selected)}</h2><div className="release-form">
        {([['headline','Headline'],['text','Text'],['picture','Picture'],['button','Button']] as [keyof WelcomeStepContent,string][]).map(([key,label]) =>
          <label key={key}>{label}{key === 'picture' ? <select className="release-field" value={draft.picture ?? ''} onChange={event => setContent({...content,[selected]:{...draft,picture:event.target.value}})}>
            <option value="">Default artwork</option><option value="character-the-watchman">Watchman</option><option value="event-new-at-x-team">New at X-Team</option></select> :
            <input className="release-field" maxLength={key === 'text' ? 300 : 100} value={draft[key] ?? ''} onChange={event => setContent({...content,[selected]:{...draft,[key]:event.target.value}})}/>}</label>)}
        <label>Arrival reward in X-Coins<input className="release-field" type="number" min={0} max={10000} value={reward} onChange={e => setReward(Math.max(0,Math.min(10000,Number(e.target.value)||0)))}/></label>
        <div className="report-actions"><button type="button" className="fr-btn gh sm" disabled={steps.indexOf(selected) <= 0} onClick={() => {
          if (['arrival','consent'].includes(selected) && !window.confirm('This is a suggested step. Move it anyway?')) return
          const order = [...steps], index = order.indexOf(selected)
          const previous = order[index-1]
          order[index-1] = order[index]
          order[index] = previous
          setSteps(order)
        }}>Move up</button>
        <button type="button" className="fr-btn gh sm bad" disabled={!steps.includes(selected)} onClick={() => {
          if (['arrival','consent'].includes(selected) && !window.confirm('This is a suggested step. Turn it off anyway?')) return
          const next = steps.filter(step => step !== selected)
          setSteps(next);setSelected(next[0] ?? 'arrival')
        }}>Turn off</button></div>
      </div></section>
      <section className="welcome-editor-preview"><span className="fr-k">Phone preview</span><div className="release-card"><ReleaseImage name={draft.picture || 'character-the-watchman'} alt=""/><h2>{draft.headline || welcomeTitle(selected)}</h2>{draft.text && <p>{draft.text}</p>}<button className="fr-btn pri sm" onClick={() => onPreview(source,steps,reward,content)}>{draft.button || 'Preview flow'}</button></div></section>
    </div>
    <OnboardingDataMap/>
  </section>
}

const dataMap = [
  ['Work email','X-Team account','Sign-in and account support','You, Admins and assigned staff with permission','Account policy pending'],
  ['Personal email, phone, address and tax ID','XTU or first Vault order that ships','Ship Vault orders and Wizard packages','You, Admins, Wizards and scoped Vault access','Retention pending approval'],
  ['X-Coins and items','XTU, activity and Vault orders','Credits, inventory and history','You and Admins','Retention pending approval'],
  ['Contact choices','Your onboarding choices','Record consent and delivery preferences','You and authorised support','Retention pending approval'],
  ['Wizard hello and booking','Your Wizard and booking choice','Connect newcomers with their Wizard','You and assigned Wizard','Retention pending approval'],
]
function OnboardingDataMap() {
  return <details className="release-card settings-block"><summary>Onboarding data map</summary>
    <p>Proposed retention needs the data protection owner’s review.</p>
    <div className="overflow-x-auto"><table className="settings-matrix"><thead><tr>{['Data','Source','Purpose','Who sees it','Retention'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{dataMap.map(([field,...values]) => <tr key={field}><th scope="row">{field}</th>{values.map(value => <td key={value}>{value}</td>)}</tr>)}</tbody></table></div>
  </details>
}
