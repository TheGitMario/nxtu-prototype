import { useId, useState } from 'react'
import type { DemoData } from '../mock/mockData'
import type { Person } from '../types'
import { allPosts, awardsFor, canReadPost, profileCounters, type ProfileDetailsField, type SocialState, type SocialWorld } from '../services/socialState'
import { DEMO_NOW, formatDay } from '../services/feedLogic'
import { anniversaryArt, anniversaryDate, clientByline, memberMonths, updateHighlights, type ProfileChoices, type ProfileClient, type StoryMoment } from '../services/profileStory'
import FullPage from './FullPage'
import Avatar from './Avatar'
import Body from './Body'
import Sheet from './Sheet'
import ReleaseImage from './ReleaseImage'
import ProfilePrivate from './ProfilePrivate'
import { CoinIcon, EditIcon, LockIcon, PhotoIcon, PinIcon, SlackIcon, StarIcon } from './icons'

const covers = [
  ['cover-xlbl-hoodie-sunset','Sunset'], ['event-xoutpost-2027-banner','Outpost'], ['space-xforest-cover','XForest'],
  ['cover-kmf','KMF'], ['cover-watchman','Watchman'], ['cover-x-culture-pattern','Culture'], ['cover-xoutpost-noronha-2025','Noronha'],
] as const
const demoMoments: StoryMoment[] = [
  { id: 'lisbon', title: 'Lisbon Outpost 2026', kind: 'Was there', date: '2026-08-19', description: 'Four days, one house in Lisbon, 22 X-Teamers.', image: 'cover-xlbl-hoodie-sunset' },
  { id: 'claude', title: 'Claude Certified', kind: 'Certified', date: '2026-05-22', description: 'Passed with the Claude Certified, together crew.', image: 'space-x-academy-banner' },
  { id: 'arena', title: 'Arena S12 · second place', kind: 'Competition', date: '2026-02-05', image: 'row-arena', landing: true },
]
const monthYear = (date: Date) => new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
const cleanTags = (value: string) => [...new Set(value.split(',').map(tag => tag.trim().slice(0, 35)).filter(Boolean))].slice(0, 12)
function MomentCard({ moment }: { moment: StoryMoment }) {
  return <li className="release-card moment-card">
    {moment.image && <ReleaseImage name={moment.image} landing={moment.landing} alt=""/>}
    <span className="story-pinned" aria-hidden="true"><PinIcon size={15}/></span>
    <div><span className={`release-tag ${moment.kind === 'Was there' ? 'gold' : 'pu'}`}>{moment.kind}</span><h3>{moment.title}</h3>
      {moment.description && <p>{moment.description}</p>}{moment.manual && <small>Added by you</small>}</div>
  </li>
}

export default function Profile({ data, world, state, person, viewer, opener, onClose, onPost, onThank, onNotice, onSearch, sourceScroll,
  choices, clients, onUpdate, onAskClient, onShow, onLedger, onOrders, onAchievements }: {
  sourceScroll?: number; data: DemoData; world: SocialWorld; state: SocialState; person: Person; viewer: Person; opener: HTMLElement | null
  onSearch(query: string, opener: HTMLElement): void; onClose(): void; onPost(id: string, opener: HTMLElement): void; onThank(uid: string, opener: HTMLElement): void
  onNotice(text: string): void; choices: ProfileChoices; clients: ProfileClient[]; onUpdate(patch: ProfileChoices): void; onAskClient(name: string): void
  onShow(uid: string, field: ProfileDetailsField): string | null; onLedger(opener: HTMLElement, uid: string): void
  onOrders(opener: HTMLElement): void; onAchievements(): void
}) {
  const profile = data.profiles.find(item => item.uid === person.uid)
  const own = viewer.uid === person.uid
  const [tab, setTab] = useState<'Story' | 'Posts'>('Story')
  const [sheet, setSheet] = useState<{ kind: 'edit' | 'story' | 'thanks' | 'photo'; opener: HTMLElement } | null>(null)
  const [given, setGiven] = useState(false)
  const [older, setOlder] = useState(false)
  const [replacement, setReplacement] = useState<string | null>(null)
  const [newMoment, setNewMoment] = useState('')
  const [clock] = useState(Date.now)
  if (!profile) return <p className="release-empty">This profile is unavailable.</p>

  const years = Math.floor(memberMonths(profile.xteamerSince, DEMO_NOW) / 12)
  const counts = profileCounters(world, state, person.uid)
  const pinIds = choices.highlightIds ?? (person.uid === 'demo-nadia' ? demoMoments.map(moment => moment.id) : [])
  const moments: StoryMoment[] = [...(person.uid === 'demo-nadia' ? demoMoments : []), ...(choices.extra ?? []),
    ...awardsFor(world,state,person.uid).filter(award => !award.trophyId.startsWith('anniversary-') && !(person.uid==='demo-nadia' && award.trophyId==='lisbon-2026')).map(award => ({ id: award.trophyId, title: (world.trophies ?? []).find(item => item.id === award.trophyId)?.name ?? 'Achievement',
      kind: 'Achievement', date: award.awardedAt }))]
  const shownMoments = moments.filter(moment => !choices.hiddenIds?.includes(moment.id))
  const highlights = pinIds.flatMap(id => shownMoments.filter(moment => moment.id === id))
  const pastYears = Array.from({ length: years + 1 }, (_, i) => anniversaryDate(profile.xteamerSince, years - i).getUTCFullYear())
  const client = clientByline(choices, clients)
  const posts = allPosts(world, state).filter(post => {
    const group = data.groups.find(group => group.id === post.groupId)
    return (!post.groupId || group?.access === 'open') && canReadPost(world, state, post, viewer.uid)
  }).sort((a,b) => b.publishedAt.localeCompare(a.publishedAt))
  const received = posts.filter(post => post.thanks?.toUid === person.uid)
  const givenPosts = posts.filter(post => post.thanks && post.authorUid === person.uid)
  const myInterests = data.profiles.find(row => row.uid === viewer.uid)?.into ?? []
  const shared = (choices.into ?? profile.into).filter(tag => myInterests.includes(tag))
  const open = (kind: NonNullable<typeof sheet>['kind'], opener: HTMLElement) => setSheet({kind, opener})
  const close = () => { setSheet(null); setReplacement(null) }
  const pin = (id: string, replace?: string) => {
    const next = updateHighlights(pinIds, id, replace)
    if (next) { onUpdate({ highlightIds: next }); setReplacement(null) }
    else setReplacement(id)
  }
  const quote = (post: typeof posts[number]) => {
    const author = data.people.find(row => row.uid === post.authorUid)
    return <li key={post.id} className="release-card story-quote">
      <Body text={post.body} people={data.people}/>
      <footer>{author && <><Avatar uid={author.uid} name={author.displayName} size={22}/><span>{author.displayName.split(' ')[0]} · {monthYear(new Date(post.publishedAt))}{post.thanks && ` · +${post.thanks.coins} X-Coins`}</span></>}<button type="button" className="release-link" onClick={e => onPost(post.id,e.currentTarget)}>Open thanks</button></footer>
    </li>
  }
  const thanks = received.length > 0 && <section className="release-group"><header><h2>Thanked for</h2><button type="button" className="release-link" onClick={e => open('thanks',e.currentTarget)}>All {received.length}</button></header><ul className="release-list">{received.slice(0,2).map(quote)}</ul></section>
  const memberPin = years > 0 && years <= 9 ? anniversaryArt(years) ?? `pin-anniversary-year-${years}` : null

  return <FullPage sourceScroll={sourceScroll} className="profile-page release-profile" onBack={onClose} opener={opener}>
    <div className="story-cover"><ReleaseImage name={choices.cover ?? covers[0][0]} alt="" priority/></div>
    <header className="story-header">
      <button type="button" className="story-back key" onClick={onClose} aria-label="Back from profile">‹</button>
      <button type="button" className="story-photo" aria-label="View profile photo" onClick={e => open('photo',e.currentTarget)}>
        {choices.photo ? <ReleaseImage name={choices.photo} alt="" className="story-portrait"/> : <Avatar uid={person.uid} name={person.displayName} size={76}/>}
        {memberPin && <ReleaseImage name={memberPin} className="story-photo-pin" alt=""/>}
      </button>
      <h1>{person.displayName}</h1>
      <p>{profile.roleTitle}{client && <> <strong className="text-accent">@ {client}</strong></>} · {profile.city} · {new Intl.DateTimeFormat('en', { timeZone: profile.timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(clock))} there · House {profile.house}</p>
      <p className="membership-chip">{memberPin && <ReleaseImage name={memberPin} alt=""/>}{years > 0 ? `${years} ${years === 1 ? 'year' : 'years'} as a member` : 'New member'} · since {monthYear(new Date(profile.xteamerSince))}</p>
      <div className="story-actions">{own ? <>
        <button type="button" className="fr-btn neu sm" onClick={e => open('edit',e.currentTarget)}><EditIcon size={15}/>Edit profile</button>
        <button type="button" className="fr-btn gh sm" onClick={e => open('story',e.currentTarget)}><PinIcon size={15}/>Edit Story</button>
      </> : <>
        <button type="button" className="fr-btn neu sm" onClick={() => onNotice('Message on Slack is simulated in this prototype.')}><SlackIcon size={15}/>Message on Slack</button>
        <button type="button" className="fr-btn pri sm" onClick={e => onThank(person.uid,e.currentTarget)}><StarIcon size={15}/>Thank</button>
      </>}</div>
      {own && <section className="release-card story-own"><button type="button" onClick={e => onLedger(e.currentTarget, person.uid)}><CoinIcon size={20}/><b>{((world.startingBalances[person.uid]?.xcoin ?? 0) + (state.coinDelta[person.uid] ?? 0)).toLocaleString('en-US')} X-Coins</b><span className="fr-k">History</span><span aria-hidden="true">›</span></button>
        <button type="button" onClick={e => onOrders(e.currentTarget)}><LockIcon size={18}/><b>Orders and private details</b><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="m6 4 4 4-4 4"/></svg></button></section>}
      <div className="story-tags">{(['helpsWith','into'] as const).map(key => <div key={key} aria-label={key === 'helpsWith' ? 'Helps with' : 'Into'} data-tags={key}>
        {(choices[key] ?? profile[key]).map(tag => <button type="button" key={tag} className="fr-chip" onClick={e => onSearch(tag,e.currentTarget)}>{tag}</button>)}</div>)}</div>
    </header>
    <ProfilePrivate key={viewer.uid + ':' + person.uid} {...{world,state,viewer,person,onShow,onLedger}}/>
    <div role="tablist" aria-label="Profile sections" className="release-tabs profile-tabs" onKeyDown={e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return
      e.preventDefault()
      const next = e.key === 'Home' ? 'Story' : e.key === 'End' ? 'Posts' : tab === 'Story' ? 'Posts' : 'Story'
      setTab(next)
      e.currentTarget.querySelectorAll('button')[next === 'Story' ? 0 : 1].focus()
    }}>{(['Story','Posts'] as const).map(value => <button key={value} type="button" role="tab" aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} onClick={() => setTab(value)}>{value}</button>)}</div>
    <div role="tabpanel" aria-label={tab} className="release-columns">
      <div>{tab === 'Posts' ? <ul className="release-list release-group">
        {posts.filter(post => post.authorUid === person.uid).map(post => <li key={post.id} className="release-card story-quote">
          <p>{formatDay(post.publishedAt)}</p><Body text={post.body} people={data.people}/>
          <button type="button" className="release-link" onClick={e => onPost(post.id,e.currentTarget)}>Open post</button></li>)}
        {!posts.some(post => post.authorUid === person.uid) && <li className="release-empty">Posts will appear here.</li>}
      </ul> : <>
        {(highlights.length > 0 || own) && <section className="release-group"><header><h2>Highlights</h2>{highlights.length > 0 && <span className="fr-hint">Pinned by {person.displayName.split(' ')[0]}</span>}</header>
          {highlights.length ? <ul className="story-highlights">{highlights.map(moment => <MomentCard key={moment.id} moment={moment}/>)}</ul> : <p className="release-empty">Pin up to 3 things you’re proud of.</p>}
        </section>}
        <section className="release-group"><header><h2>By the numbers</h2></header>
          <dl className="story-numbers">{[[years,'Years as a member',`Since ${pastYears.at(-1)}`],[counts.thanksReceived,'Thanks received','Servant heart'],[counts.thanksGiven,'Thanks given','Grateful mind'],[counts.challengesTaken,'Challenges taken','KMF']].map(([count,label,value]) => <div className="release-card" key={label}><dt>{label}</dt><dd>{count}</dd><small className="fr-k">{value}</small></div>)}</dl>
        </section>
        <div className="story-thanks-phone">{thanks}</div>
        <section className="release-group"><header><h2>Years as a member</h2></header><ol className="story-timeline">
          {(older ? pastYears : pastYears.slice(0,2)).map(year => {
            const index = year - pastYears.at(-1)!
            return <li className="story-year" key={year}>
              <div className="story-year-heading"><h3>{year}</h3>{anniversaryArt(index) && <ReleaseImage name={anniversaryArt(index)!}/>}
                {index > 0 && <span className="fr-k">Year {index} pin · {monthYear(new Date(profile.xteamerSince)).split(' ')[0]}</span>}</div>
              {!index && <p>Became a member</p>}
              {shownMoments.filter(moment => Number(moment.date.slice(0,4)) === year).map(moment => <div className="release-card story-timeline-entry" key={moment.id}>
                {moment.image && <ReleaseImage name={moment.image} landing={moment.landing} alt=""/>}<div><span className="release-tag pu">{moment.kind}</span><strong>{moment.title}</strong>{moment.description && <p>{moment.description}</p>}</div></div>)}
            </li>
          })}</ol>
          {pastYears.length > 2 && <button type="button" className="release-link" onClick={() => setOlder(value => !value)}>{older ? 'Show fewer years' : `Show ${pastYears.at(-1)} to ${pastYears[2]}`}</button>}
        </section>
      </>}</div>
      {tab === 'Story' && <aside className="release-aside release-group"><div className="story-thanks-desktop">{thanks}</div><section className="release-card"><h2>Anniversary pins <span className="release-tag gold">{Math.min(years,9)} of 9</span></h2>
        <div className="story-pin-row">{Array.from({length: 9},(_,index) => <ReleaseImage key={index} name={`pin-anniversary-year-${index+1}`} alt={`Anniversary pin, year ${index+1}`} className={index >= years ? 'pin-unearned' : ''}/>)}</div>
        <button type="button" className="release-link" onClick={onAchievements}>Achievements ›</button></section>
        {!own && shared.length > 0 && <section className="release-card"><h2>You’re both into</h2><p>{shared.join(' · ')}</p></section>}</aside>}
    </div>
    {sheet?.kind === 'photo' && <Sheet className="release-sheet profile-photo-sheet" title={person.displayName} returnFocus={sheet.opener} onClose={close}>
      {choices.photo ? <ReleaseImage imgClassName="max-h-80" name={choices.photo} alt={person.displayName}/> : <Avatar uid={person.uid} name={person.displayName} size={160}/>}
    </Sheet>}
    {sheet?.kind === 'thanks' && <Sheet className="release-sheet" title="Thanked for" returnFocus={sheet.opener} onClose={close}>
      <div className="release-tabs"><button type="button" aria-selected={!given} onClick={() => setGiven(false)}>Received</button><button type="button" aria-selected={given} onClick={() => setGiven(true)}>Given</button></div>
      <ul className="release-list release-group">{(given ? givenPosts : received).map(quote)}</ul>
    </Sheet>}
    {sheet?.kind === 'edit' && own && <ProfileEditor {...{ choices, profile, clients, onAskClient }} opener={sheet.opener} onClose={close} onSave={patch => {onUpdate(patch);close()}}/>}
    {sheet?.kind === 'story' && own && <Sheet title="Your Story" className="release-sheet story-editor-sheet" returnFocus={sheet.opener} onClose={close}
      action={<button type="button" className="fr-btn pri sm" onClick={close}>Done</button>}>
      <p>Pin up to 3 highlights. Hide anything you’d rather skip.</p>
      {[true,false].map(pinned => <section key={String(pinned)} className="release-group">
        <header><h3 className="fr-k">{pinned ? 'Pinned' : 'Everything else'}</h3>{pinned && <span className="fr-tag gold">{pinIds.length} of 3</span>}</header>
        <ul className="release-list">{moments.filter(moment => pinIds.includes(moment.id) === pinned).map(moment => <li key={moment.id} className="release-card story-edit-row">
          {moment.image && <ReleaseImage name={moment.image} landing={moment.landing} alt=""/>}
          <span><strong>{moment.title}</strong><small>{moment.kind} · {moment.manual ? 'Added by you' : 'NXTU'}</small></span>
          <button type="button" className="fr-btn gh sm" aria-pressed={pinned} onClick={() => pin(moment.id)}><PinIcon size={15}/>{pinned ? 'Unpin' : 'Pin'}</button>
          <button type="button" className="fr-btn gh sm" onClick={() => onUpdate({ hiddenIds: choices.hiddenIds?.includes(moment.id) ? choices.hiddenIds.filter(id => id !== moment.id) : [...(choices.hiddenIds ?? []),moment.id] })}>{choices.hiddenIds?.includes(moment.id) ? 'Show' : 'Hide'}</button>
        </li>)}</ul>
      </section>)}
      {replacement && <section className="release-card story-quote"><h3>Which highlight should this replace?</h3>
        {moments.filter(moment => pinIds.includes(moment.id)).map(moment => <button key={moment.id} className="release-link block" onClick={() => pin(replacement,moment.id)}>{moment.title}</button>)}
        <button type="button" className="release-link" onClick={() => setReplacement(null)}>Cancel</button></section>}
      <form className="release-form" onSubmit={e => { e.preventDefault(); if (!newMoment.trim()) return
        onUpdate({ extra: [...(choices.extra ?? []),{id: crypto.randomUUID(), title:newMoment.trim(), date:new Date(DEMO_NOW).toISOString(), kind:'Added by you', manual:true}] });setNewMoment('') }}>
        <label>Add something NXTU can’t see<input className="release-field" placeholder="A certificate, talk or award" value={newMoment} maxLength={100} onChange={e => setNewMoment(e.target.value)}/></label>
        <button type="submit" className="tactile-purple">Add to Story</button>
      </form>
    </Sheet>}
  </FullPage>
}

function ProfileEditor({ choices, profile, clients, opener, onClose, onSave, onAskClient }: {
  choices: ProfileChoices; profile: DemoData['profiles'][number]; clients: ProfileClient[]; opener: HTMLElement
  onClose(): void; onSave(patch: ProfileChoices): void; onAskClient(name: string): void
}) {
  const [clientName,setClientName] = useState('')
  const [filter,setFilter] = useState('')
  const [photo,setPhoto] = useState(choices.photo)
  const [error,setError] = useState('')
  const formId = useId()
  return <Sheet title="Edit your card" className="release-sheet profile-editor-sheet" returnFocus={opener} onClose={onClose}
    action={<button type="submit" form={formId} className="fr-btn pri sm">Save</button>}><form id={formId} className="release-form" onSubmit={e => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    onSave({ helpsWith:cleanTags(String(form.get('helps'))), into:cleanTags(String(form.get('into'))), cover:String(form.get('cover')),
      showClient:form.has('showClient') || !!choices.clientId && !!clients.find(row => row.id === choices.clientId && row.askedBy),clientId:String(form.get('client')) || choices.clientId,photo })
  }}>
    <div className="story-edit-photo">
      {photo ? <ReleaseImage name={photo} alt="" width={52} height={52}/> : <Avatar uid={profile.uid} name="" size={52}/>}
      <label className="fr-btn gh sm"><PhotoIcon size={15}/>Change photo<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
      const file = e.target.files?.[0]; if (!file) return
      if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 1_000_000) { setError('Choose a PNG, JPEG or WebP under 1 MB.'); return }
      const reader = new FileReader(); reader.onload = () => { setPhoto(String(reader.result)); setError('') }; reader.readAsDataURL(file)
    }}/></label></div>{error && <p role="alert">{error}</p>}
    <details className="story-edit-choice"><summary>Cover <span>Change ›</span></summary><fieldset><legend className="sr-only">Cover</legend><div className="story-cover-choices">
      {covers.map(([name,label]) => <label key={name}><input type="radio" name="cover" value={name} defaultChecked={name === (choices.cover ?? covers[0][0])}/>
        <ReleaseImage name={name} alt=""/><span>{label}</span></label>)}
    </div></fieldset></details>
    <label>Helps with<input data-initial-focus className="release-field" name="helps" defaultValue={(choices.helpsWith ?? profile.helpsWith).join(', ')}/></label>
    <label>Into<input className="release-field" name="into" defaultValue={(choices.into ?? profile.into).join(', ')}/></label>
    <details className="story-edit-choice"><summary>Your client <span>Change ›</span></summary><fieldset className="release-form"><legend className="sr-only">Your client</legend>
      <label><input type="checkbox" name="showClient" defaultChecked={choices.showClient}/> Show my client on my profile</label>
      <p>Only people at X-Team see it.</p>
      <label>Find a client<input className="release-field" value={filter} onChange={e => setFilter(e.target.value)}/></label>
      <select name="client" aria-label="Client" className="release-field" defaultValue={choices.clientId ?? ''}><option value="">A client</option>
        {clients.filter(client => client.allowed && (client.name.toLowerCase().includes(filter.toLowerCase()) || client.id === choices.clientId)).map(client => <option key={client.id} value={client.id}>{client.name}</option>)}</select>
      <label>My client isn’t listed<input className="release-field" maxLength={80} value={clientName} onChange={e => setClientName(e.target.value)}/></label>
      <button type="button" className="release-link" disabled={!clientName.trim()} onClick={() => {onAskClient(clientName);setClientName('')}}>Ask to add it</button>
    </fieldset></details>
    <section><h3 className="fr-k">From X-Team’s records</h3><ul className="release-card story-edit-records">
      <li>{profile.roleTitle} · {profile.city}<LockIcon size={13}/></li>
      <li>House {profile.house}<LockIcon size={13}/></li>
      <li>Member since {monthYear(new Date(profile.xteamerSince))}<LockIcon size={13}/></li>
    </ul></section>
    <p>Change your address, phone and tax ID in Orders and private details.</p>
  </form></Sheet>
}
