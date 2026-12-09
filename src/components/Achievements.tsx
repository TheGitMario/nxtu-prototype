import { useState } from 'react'
import type { Person, Profile, Trophy } from '../types'
import { isGoing, type Attendance } from '../services/attendance'
import { DEMO_NOW } from '../services/feedLogic'
import { canGrantAchievement } from '../services/permissions'
import { anniversaryDate, anniversaryMonthDay, anniversaryMonthYear, daysUntilAnniversary, memberMonths } from '../services/profileStory'
import { awardsFor, trophyProgress, type SocialState, type SocialWorld } from '../services/socialState'
import ReleaseImage from './ReleaseImage'
import Sheet from './Sheet'
import ProgressMeter from './ProgressMeter'

const illustrations: Record<string,{ name:string; landing?:boolean }> = {
  'lisbon-2026':{name:'cover-xlbl-hoodie-sunset'}, 'arena-s12':{name:'row-arena',landing:true},
  'idol-2026':{name:'hero-the-idol',landing:true}, 'received-10':{name:'badge-servant-heart'},
  'given-1':{name:'badge-first'}, 'given-50':{name:'badge-teacher'}, 'challenge-10':{name:'badge-clutch'}, 'events-5':{name:'badge-ready'},
}
const valueIcons: Record<string,string> = { servant_heart:'value-servant-heart',grateful_mind:'value-grateful-mind',kmf:'value-keep-moving-forward' }
const resultDescriptions: Record<string,string> = { 'arena-s12':'Given by Ana with House Quantum', 'idol-2026':'Given by an admin after the final' }
const onPins = (id:string) => /^(anniversary-|outpost-|xsummit-)/.test(id)


const values = { servant_heart: 'Servant heart', grateful_mind: 'Grateful mind', kmf: 'Keep moving forward', was_there: 'Was there and results' }
interface Pin { name: string; image: string; earned: boolean; date?: Date; description: string; caption?:string; status?:string; year?:number }
const date = (value: Date) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(value)

export default function Achievements({ viewer, profile, world, state, attendance, onShare, onCreate, onGrant, onBack }: {
  viewer: Person; profile?: Profile; world: SocialWorld; state: SocialState; attendance:Attendance
  onShare(text: string): void; onCreate(name: string, value: Trophy['value'], threshold: number): void
  onGrant(achievementId: string, recipients: string[]): void; onBack?(): void
}) {
  const [detail,setDetail] = useState<{ pin: Pin; opener: HTMLElement } | null>(null)
  const [admin,setAdmin] = useState<{ mode: 'create' | 'grant'; id?: string; opener: HTMLElement } | null>(null)
  const [mode,setMode] = useState<Trophy['value']>('was_there')
  const [recipients,setRecipients] = useState<string[]>([])
  const [query,setQuery] = useState('')
  const awards = awardsFor(world,state,viewer.uid)
  const has = (id: string) => awards.some(award => award.trophyId === id)
  const start = profile?.xteamerSince ?? new Date(DEMO_NOW).toISOString()
  const years = Math.floor(memberMonths(start, DEMO_NOW) / 12)
  const outposts = Math.max(world.counters?.[viewer.uid]?.outposts ?? 0, awards.filter(award =>
    (world.trophies ?? []).some(item => item.id === award.trophyId && /outpost/i.test(item.name) && !onPins(item.id))).length)
  const catalog = (world.trophies ?? []).filter(item => item.id !== 'arrived')
  const nextAnniversary = anniversaryDate(start,years+1)
  const nextOutpost = [3,8,12].find(target => target > outposts)
  const anniversary: Pin[] = Array.from({length:9},(_,i) => ({
    name: `Year ${i+1}`, year:i+1, image: `pin-anniversary-year-${i+1}`, earned: i < years, date: anniversaryDate(start,i+1), description: 'One for every year as a member, on the day you joined.', caption: `Year ${i+1} · ${anniversaryMonthYear(anniversaryDate(start,i+1))}`,
  }))
  const groups: {title:string;subtitle:string;pins:Pin[]}[] = [
    { title: 'Anniversary', subtitle: years < 9 ? `Year ${years+1} in ${daysUntilAnniversary(nextAnniversary,DEMO_NOW)} days · ${anniversaryMonthDay(nextAnniversary)}` : 'Series 01 complete', pins: anniversary },
    { title: 'Outposts', subtitle: `${outposts} so far${nextOutpost ? ` · ${nextOutpost-outposts} more for ${({3:'Bronze',8:'Silver',12:'Gold'} as Record<number,string>)[nextOutpost]}` : ''}`, pins: ['Bronze','Silver','Gold'].map((name,i) => ({
      name, image: 'pin-outpost-' + name.toLowerCase(), earned: outposts >= [3,8,12][i], description: `${[3,8,12][i]} Outposts`,
    })) },
    { title: 'X-Summit', subtitle: 'Given by admins', pins: [2026,2022].map(year => ({
      name: `X-Summit ${year}`, image: `pin-xsummit-${year}`, earned: has('xsummit-' + year), status: year===2022 && !has('xsummit-2022') ? 'Before your time' : undefined, description: 'Given to X-Summit attendees.',
    })) },
  ]
  const earnedCount = awards.filter(award => award.trophyId !== 'arrived').length
  return <section className="release-layout release-achievements">
    <div className="release-heading">{onBack && <button type="button" className="fr-back fr-phone-back" aria-label="Back from Achievements" onClick={onBack}>‹</button>}<h1>Achievements</h1>
      <span className="release-tag achievement-count">{catalog.length} in all · you have {earnedCount}</span><span className="release-tag gold achievement-count-phone">{earnedCount} of {catalog.length}</span>
      {canGrantAchievement(viewer) && <button type="button" className="tactile-purple ml-auto" onClick={e => { setMode('was_there'); setAdmin({mode:'create',opener:e.currentTarget}) }}>+ New achievement</button>}</div>
    <section className="release-group"><header><h2>Pins</h2><span className="release-tag">Series 01</span></header>
      <div className="achievement-pin-layout">{groups.map(group => <section className="release-card pin-group" key={group.title} data-anniversary={group.title === 'Anniversary'}>
        <header><h3>{group.title}</h3><p>{group.title === 'Anniversary' && years < 9 ? 'One for every year as a member' : group.subtitle}</p></header>
        {group.title === 'Outposts' && <ProgressMeter label="Outpost progress" value={outposts} max={nextOutpost ?? 12}/>}
        <ul className="achievement-pins">{group.pins.map(pin => <li key={pin.name} data-earned={pin.earned}><button type="button" onClick={e => setDetail({pin,opener:e.currentTarget})}>
          <ReleaseImage className={pin.earned ? '' : 'pin-unearned'} name={pin.image}/>
          <strong className="fr-k">{pin.name}</strong><span title={pin.caption}>{pin.status ?? (pin.earned ? 'Yours' : group.title==='Outposts' ? pin.description : 'Not earned yet')}</span>
        </button></li>)}</ul>
        {group.title === 'Anniversary' && years < 9 && <div className="achievement-anniversary-progress fr-k"><span>Year {years+1} in {daysUntilAnniversary(nextAnniversary,DEMO_NOW)} days</span><ProgressMeter label="Anniversary progress" value={365-daysUntilAnniversary(nextAnniversary,DEMO_NOW)} max={365}/><span>{anniversaryMonthDay(nextAnniversary)}</span></div>}
      </section>)}</div>
    </section>
    {(['was_there','servant_heart','grateful_mind','kmf'] as const).map(value => {
      const rows = catalog.filter(item => item.value === value && !onPins(item.id))
      return rows.length > 0 && <section key={value} className="release-group"><header>
        {valueIcons[value] && <ReleaseImage className="achievement-value-icon" name={valueIcons[value]} landing alt=""/>}
        <h2>{values[value]}</h2></header>
        <ul className={value === 'was_there' ? 'release-list achievement-results' : 'release-list'}>{rows.map(item => {
          const progress = trophyProgress(world,state,viewer.uid,item)
          const earned = has(item.id) || (item.kind === 'automatic' && !!item.threshold && progress >= item.threshold)
          const holders = world.people?.filter(person => awardsFor(world,state,person.uid).some(award => award.trophyId === item.id)).length ?? 0
          const holdersLabel = holders === 0 ? 'Nobody yet' : holders === 1 ? '1 has it' : `${holders} have it`
          return <li key={item.id} className="release-card achievement-row">
            {illustrations[item.id] && <ReleaseImage {...illustrations[item.id]} className={value==='was_there' ? 'achievement-result-image' : 'achievement-badge'}/>}
            <div>{value === 'was_there' && <span className="release-tag gold">{earned ? 'Yours' : 'Was there'}</span>}<strong>{item.name}</strong>
            <p>{resultDescriptions[item.id] ?? (item.id==='lisbon-2026' && !earned ? holdersLabel + ' · not yet yours' : holdersLabel)}</p>
            {item.threshold && !earned && <div className="achievement-progress"><ProgressMeter label={item.name} max={item.threshold} value={progress}/><span>{progress}/{item.threshold}</span></div>}</div>
            {earned && value !== 'was_there' && <span className="release-tag ok">Yours</span>}
            {canGrantAchievement(viewer) && item.kind === 'given' && <button type="button" className="release-link" onClick={e => {
              setRecipients([]);setQuery('');setAdmin({mode:'grant',id:item.id,opener:e.currentTarget})
            }}>Give it</button>}
          </li>
        })}</ul>
      </section>
    })}
    {detail && <Sheet title={detail.pin.name} className="release-sheet pin-detail-sheet"
      titleAccessory={detail.pin.year ? <span className="fr-tag gold">Anniversary pin · Series 01</span> : <span className="fr-tag gold">Pin</span>}
      accessoryAboveTitle returnFocus={detail.opener} onClose={() => setDetail(null)}>
      <ReleaseImage name={detail.pin.image} className="achievement-detail-image"/>
      <p className="pin-detail-description">{detail.pin.description}</p>
      <dl className="pin-detail-facts">
        {detail.pin.date && <div><dt>{detail.pin.earned ? 'You got it' : 'Next on'}</dt><dd>{date(detail.pin.date)}</dd></div>}
        {detail.pin.year && <div><dt>Members have it</dt><dd>{world.profiles?.filter(member => memberMonths(member.xteamerSince,DEMO_NOW) >= detail.pin.year! * 12).length ?? 0}</dd></div>}
        {detail.pin.year && detail.pin.earned && years < 9 && <div><dt>Year {years+1}</dt><dd>{date(nextAnniversary)}</dd></div>}
        {detail.pin.status && <div><dt>Status</dt><dd>{detail.pin.status}</dd></div>}
      </dl>
      {detail.pin.earned && <button type="button" className="fr-btn pri w-full mt-3" onClick={() => { onShare(`I earned ${detail.pin.name} on NXTU.`);setDetail(null) }}>Share to the feed</button>}
    </Sheet>}
    {admin && <Sheet title={admin.mode === 'create' ? 'New achievement' : 'Give achievement'} className="release-sheet" returnFocus={admin.opener} onClose={() => setAdmin(null)}>
      {admin.mode === 'create' ? <form className="release-form" onSubmit={e => {
        e.preventDefault(); const form = new FormData(e.currentTarget)
        onCreate(String(form.get('name')).trim(),mode,Number(form.get('threshold')));setAdmin(null)
      }}><label>Name<input name="name" className="release-field" required maxLength={90}/></label>
        <label>How it’s earned<select className="release-field" value={mode} onChange={e => setMode(e.target.value as Trophy['value'])}>
          <option value="was_there">Given by hand</option><option value="servant_heart">Thanks received</option><option value="grateful_mind">Thanks given</option><option value="kmf">Challenges taken</option></select></label>
        {mode !== 'was_there' && <label>How many<input className="release-field" name="threshold" type="number" min="1" required/></label>}
        <button type="submit" className="tactile-purple">Create achievement</button></form> : <div className="release-form">
        <label>Start from an event<select className="release-field" defaultValue="" onChange={e => {
          const event=world.upNext?.find(event => event.id === e.target.value)
          setRecipients(event ? (world.people ?? []).filter(person => isGoing(event,attendance,person.uid)).map(person => person.uid) : [])
        }}>
          <option value="">Choose an event</option>{world.upNext?.map(event => <option key={event.id} value={event.id}>{event.title}</option>)}</select></label>
        <label>Find someone<input className="release-field" value={query} onChange={e => setQuery(e.target.value)}/></label>
        {world.people?.filter(person => person.displayName.toLowerCase().includes(query.toLowerCase())).map(person => <label key={person.uid}><input type="checkbox" checked={recipients.includes(person.uid)} onChange={e => setRecipients(list => e.target.checked ? [...list,person.uid] : list.filter(id => id !== person.uid))}/> {person.displayName}</label>)}
        <button type="button" disabled={!recipients.length} className="tactile-purple" onClick={() => { onGrant(admin.id!,recipients);setAdmin(null) }}>Give achievement</button>
      </div>}
    </Sheet>}
  </section>
}
