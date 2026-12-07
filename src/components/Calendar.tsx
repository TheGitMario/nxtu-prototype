import { publicAssetUrl } from '../services/publicAssetUrl'
import { createPortal } from 'react-dom'
import { useContext, useRef, useState } from 'react'
import { globalEventTarget, type ScheduledPost } from '../services/socialState'
import type { CalendarEvent, Group, Person, Preferences, Profile } from '../types'
import { DEMO_NOW } from '../services/feedLogic'
import { canReadGroup, eventLinkVisible, isClosed, localDay, manages, type EventDraft } from '../services/community'
import { eventArtwork, eventTime, eventTimeLines, weekStart } from '../services/eventPresentation'
import { dateTimeIso } from '../services/scheduling'
import { isGoing, type Attendance } from '../services/attendance'
import { ProfileNavigation } from './profileNavigation'
import Sheet from './Sheet'
import Avatar from './Avatar'
import EventImagePicker from './EventImagePicker'
import { CalendarIcon, ClockIcon, LinkIcon, PlusIcon } from './icons'

export interface EventProps { initialEventId?: string; events: CalendarEvent[]; groups: Group[]; viewer: Person; people: Person[]; profiles: Profile[]; attendance: Attendance; counts: Record<string, number>; zone: string; onToggle(id: string): void; onAddCalendar(id: string): void; onSpace(id: string, opener: HTMLElement): void }
const kindBadge = (event: CalendarEvent) => <span className={`event-kind ${event.kind}`}>{event.kind === 'official' ? 'Official' : 'Group'}</span>
const fallbackArt = (image: HTMLImageElement) => { if (!image.src.endsWith('/art/reference-live.jpg')) image.src = publicAssetUrl('/art/reference-live.jpg') }

export function EventList(props: EventProps) {
  const [selected, setSelected] = useState<{ id: string; opener: HTMLElement | null } | null>(() => props.initialEventId && props.events.some(e => e.id === props.initialEventId) ? { id: props.initialEventId, opener: document.activeElement as HTMLElement } : null)
  const current = props.events.find(e => e.id === selected?.id)
  return <><ul className="flex flex-col gap-3">{props.events.map(event => {
    const going = isGoing(event, props.attendance, props.viewer.uid), closed = event.groupId ? props.groups.some(g => g.id === event.groupId && isClosed(g)) : false
    const added = props.attendance[props.viewer.uid]?.[event.id]?.addedToCalendar
    return <li key={event.id} className="calendar-event">
      <button type="button" className="event-artwork" aria-label={`View ${event.title}`} onClick={e => setSelected({ id: event.id, opener: e.currentTarget })}><img src={publicAssetUrl(eventArtwork(event))} alt="" onError={e => fallbackArt(e.currentTarget)}/></button>
      <div className="event-summary"><div className="event-title-line"><button type="button" className="event-title" onClick={e => setSelected({ id: event.id, opener: e.currentTarget })}>{event.title}</button>{' '}{kindBadge(event)}</div>
        <p className="event-meta">{eventTime(event.startsAt, props.zone)} · {event.kind === 'group' ? props.groups.find(g => g.id === event.groupId)?.name ?? 'Group' : `${props.counts[event.id]} going`}</p>
        {going && <button type="button" className="event-calendar-link" aria-pressed={!!added} onClick={() => props.onAddCalendar(event.id)}><CalendarIcon size={14}/>{added ? 'Added to my calendar' : 'Add to my calendar'}</button>}
        {closed && <p className="mt-1 text-xs text-muted">Group closed · RSVP is read only.</p>}
      </div><button type="button" disabled={closed} aria-pressed={going} aria-label={`${going ? 'Cancel RSVP' : 'I’m in'} for ${event.title}`} className={`event-rsvp ${going ? 'going-button' : 'primary-button'}`} onClick={() => props.onToggle(event.id)}>{going ? '✓ In' : 'I’m in'}</button>
    </li>
  })}</ul>{!props.events.length && <p className="calendar-empty">No events for this day.</p>}
    {current && selected && createPortal(<EventDetail {...props} event={current} opener={selected.opener} onClose={() => setSelected(null)}/>, document.querySelector('[data-ui]') ?? document.body)}
  </>
}

function EventDetail({ event, opener, onClose, ...props }: EventProps & { event: CalendarEvent; opener: HTMLElement | null; onClose(): void }) {
  const onProfile = useContext(ProfileNavigation)
  const [goingList, setGoingList] = useState<HTMLElement | null>(null), [findPerson, setFindPerson] = useState('')
  const going = isGoing(event, props.attendance, props.viewer.uid), added = props.attendance[props.viewer.uid]?.[event.id]?.addedToCalendar
  const attendees = props.people.filter(p => isGoing(event, props.attendance, p.uid)).sort((a,b) => Number(b.uid === props.viewer.uid) - Number(a.uid === props.viewer.uid))
  const matches = attendees.filter(p => p.displayName.toLowerCase().includes(findPerson.trim().toLowerCase()))
  const count = props.counts[event.id], times = eventTimeLines(event, props.zone)
  const closed = !!event.groupId && props.groups.some(g => g.id === event.groupId && isClosed(g))
  const goingText = going ? count === 1 ? 'You’re going' : `You and ${count - 1} ${count === 2 ? 'other are' : 'others are'} going` : `${count} ${count === 1 ? 'person is' : 'people are'} going`
  const spaceNames: Record<string,string> = { vault: 'The Vault', xforest: 'XForest', 'standin-0': 'X-Academy', 'standin-3': 'XHQ Live' }
  return <Sheet title={event.title} titleAccessory={kindBadge(event)} accessoryAboveTitle className="event-detail-sheet" returnFocus={opener} onClose={onClose}>
    <div className="event-detail-row"><ClockIcon size={20}/><div><p className="event-local-time">{times.local}</p><p className="event-utc-time">{times.utc}</p></div></div>
    <p className="event-about">{event.about}</p>
    <div className="event-detail-row event-meeting-link"><LinkIcon size={20}/><p>{eventLinkVisible(event) ? event.link : 'The link shows here 10 minutes before it starts.'}</p></div>
    <button type="button" className="event-attendee-stack" onClick={e => { setGoingList(e.currentTarget); setFindPerson('') }}><span className="attendee-avatars">{attendees.slice(0,4).map(p => <Avatar key={p.uid} uid={p.uid} name={p.displayName} size={32}/>)}</span><span>{goingText}</span></button>
    <div className="event-detail-actions"><button type="button" disabled={closed} aria-pressed={going} className={going ? 'going-button' : 'primary-button'} onClick={() => props.onToggle(event.id)}>{going ? '✓ You’re in' : 'I’m in'}</button>{going && <button type="button" className="event-add-calendar" aria-pressed={!!added} onClick={() => props.onAddCalendar(event.id)}><CalendarIcon size={17}/>{added ? 'Added to my calendar' : 'Add to my calendar'}</button>}</div>
    {event.spaceId && <button type="button" className="event-open-space" onClick={e => { onClose(); props.onSpace(event.spaceId!, e.currentTarget) }}>Open {event.spaceId === 'vault' ? 'The Vault' : `the ${spaceNames[event.spaceId] ?? 'connected'}`} Space ›</button>}
    {event.lastEditedByUid && <p className="event-edited">Last edited by {props.people.find(p => p.uid === event.lastEditedByUid)?.displayName}</p>}
    {goingList && createPortal(<Sheet title={`Going · ${count}`} className="event-going-sheet" returnFocus={goingList} onClose={() => setGoingList(null)}><label className="attendee-search"><span className="sr-only">Find someone going</span><input value={findPerson} onChange={e => setFindPerson(e.target.value)} placeholder="Find someone" /></label><ul className="going-people">{matches.map(p => {
      const profile = props.profiles.find(v => v.uid === p.uid)
      return <li key={p.uid}><Avatar uid={p.uid} name={p.displayName}/><div><button type="button" onClick={() => { onClose(); onProfile(p.uid, opener) }} className="text-sm font-semibold">{p.uid === props.viewer.uid ? 'You' : p.displayName}</button>{profile && <p className="text-xs text-muted mt-1">{profile.city} · {eventTime(new Date(DEMO_NOW).toISOString(),profile.timeZone)} local</p>}</div></li>
    })}</ul>{!matches.length && <p role="status" className="calendar-empty">{findPerson.trim() ? 'No attendees match your search.' : 'No attendees yet.'}</p>}</Sheet>, document.querySelector('[data-ui]') ?? document.body)}
  </Sheet>
}
/** Friendly label; all date arithmetic still uses the actual IANA zone. */
function zoneLabel(zone: string) {
  const names: Record<string,string> = { 'America/Sao_Paulo': 'Brasília', 'Europe/Lisbon': 'Lisbon', 'Etc/UTC': 'UTC', UTC: 'UTC' }
  return `${names[zone] ?? zone.split('/').at(-1)?.replaceAll('_',' ') ?? zone} time`
}
export function CalendarView(props: EventProps & { preferences: Preferences; onPreference(value: boolean): void; scheduled?: ScheduledPost[]; onScheduled?(): void; onCreate(draft: EventDraft, banner: boolean, announcement?: string | null): string | null }) {
  const today = localDay(new Date(DEMO_NOW).toISOString(), props.zone), firstWeek = weekStart(today)
  const [offset, setOffset] = useState(() => { const initial = props.events.find(e => e.id === props.initialEventId); return initial ? Math.round((weekStart(localDay(initial.startsAt,props.zone)) - firstWeek) / 604800000) : 0 })
  const [day, setDay] = useState<string | null>(() => { const initial = props.events.find(event => event.id === props.initialEventId); return initial ? localDay(initial.startsAt,props.zone) : null }), [form, setForm] = useState<HTMLElement | null>(null)
  const schedule = useRef<HTMLDivElement>(null)
  const days = Array.from({ length: 7 }, (_,i) => new Date(firstWeek + offset * 604800000 + i * 86400000))
  const moveWeek = (direction: number) => { setOffset(value => value + direction); setDay(null) }
  const canCreate = props.viewer.roles.includes('admin') || props.groups.some(g => manages(g,props.viewer) && !isClosed(g))
  const inView = (at: string) => { const date = localDay(at,props.zone); return date >= days[0].toISOString().slice(0,10) && date <= days[6].toISOString().slice(0,10) }
  const rows = props.events.filter(e => inView(e.startsAt))
  const dates = [...new Set([...rows.map(event => localDay(event.startsAt,props.zone)), ...(day ? [day] : [])])].sort()
  const activeDay = day ?? (dates.includes(today) ? today : dates[0] ?? days[0].toISOString().slice(0,10))
  const chooseDay = (key: string) => {
    setDay(key)
    requestAnimationFrame(() => schedule.current?.querySelector<HTMLElement>(`[data-date="${key}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' }))
  }
  return <section className="calendar-view" aria-label="Calendar"><div className="calendar-intro"><div className="calendar-heading"><h1 className="screen-title">Calendar<span className="sheet-title-stop">.</span></h1><p title={props.zone}>{zoneLabel(props.zone)}</p>{canCreate && <button type="button" className="calendar-create" onClick={e => setForm(e.currentTarget)}><PlusIcon size={16}/>Add event</button>}</div>
    <div className="calendar-week-navigation"><button type="button" aria-label="Previous week" onClick={() => moveWeek(-1)}>‹</button><span>{new Intl.DateTimeFormat('en',{ month: 'short', day: 'numeric', timeZone: 'UTC' }).format(days[0])} – {new Intl.DateTimeFormat('en',{ month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(days[6])}</span><button type="button" aria-label="Next week" onClick={() => moveWeek(1)}>›</button></div>
    <div className="calendar-week" aria-label="Choose a day" onKeyDown={e => { if (e.altKey && ['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); moveWeek(e.key === 'ArrowRight' ? 1 : -1) } }}>
      {days.map(date => { const key = date.toISOString().slice(0,10), active = activeDay === key; const hasEvents = props.events.some(e => localDay(e.startsAt,props.zone) === key)
        return <button type="button" key={key} aria-label={key} aria-pressed={active} onClick={e => { chooseDay(key); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }) }}><span>{new Intl.DateTimeFormat('en',{ weekday: 'short', timeZone: 'UTC' }).format(date)}</span><strong>{date.getUTCDate()}</strong><span aria-label={hasEvents ? 'Has events' : undefined} className={`calendar-day-dot ${hasEvents ? 'has-events' : ''}`}/></button>
      })}</div></div>
    <label className="calendar-sync"><CalendarIcon size={22}/><span className="calendar-sync-copy"><strong>Every event in my Google Calendar</strong><small>One switch. Invites come with the link.</small></span><input aria-label="Every event in my Google Calendar" title="Simulated in this prototype" role="switch" type="checkbox" checked={props.preferences.allEventsToGoogle} onChange={e => props.onPreference(e.target.checked)}/></label>
    {!!props.scheduled?.length && <button type="button" className="calendar-scheduled-link" onClick={props.onScheduled}>Manage scheduled posts · {props.scheduled.length}</button>}
    <div ref={schedule} className="calendar-days">{dates.map(date => <section key={date} data-date={date} className={`calendar-day ${date === activeDay ? 'is-active' : ''}`} aria-label={date}><h2 className="calendar-day-heading">{date === today ? 'Today · ' : ''}{`${new Intl.DateTimeFormat('en',{ weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))} ${new Date(`${date}T12:00:00Z`).getUTCDate()}`}</h2><div className="calendar-day-events"><EventList {...props} initialEventId={props.initialEventId && rows.some(event => event.id === props.initialEventId && localDay(event.startsAt,props.zone) === date) ? props.initialEventId : undefined} events={rows.filter(event => localDay(event.startsAt,props.zone) === date)}/></div></section>)}</div>
    {!dates.length && <p className="calendar-empty">No events for this week.</p>}
    {form && createPortal(<EventForm {...props} opener={form} onClose={() => setForm(null)} onCreate={(draft,banner,announcement) => { const error = props.onCreate(draft,banner,announcement); if (!error) { setForm(null); setDay(localDay(draft.startsAt,props.zone)); setOffset(Math.round((weekStart(localDay(draft.startsAt,props.zone)) - firstWeek) / 604800000)) } return error }}/>, document.querySelector('[data-ui]') ?? document.body)}
  </section>
}
function EventForm({ viewer, groups, zone, opener, onClose, onCreate }: EventProps & { opener: HTMLElement; onClose(): void; onCreate(draft: EventDraft, banner: boolean, announcement?: string | null): string | null }) {
  const authorized = groups.filter(g => manages(g,viewer) && !isClosed(g) && canReadGroup(g,viewer))
  const [title,setTitle] = useState(''), [about,setAbout] = useState(''), [date,setDate] = useState(''), [time,setTime] = useState('09:00'), [endDate,setEndDate] = useState(''), [endTime,setEndTime] = useState(''), [kind,setKind] = useState(viewer.roles.includes('admin') ? 'official' : authorized[0]?.id ?? ''), [link,setLink] = useState(''), [image,setImage] = useState(''), [banner,setBanner] = useState(false), [alsoPost,setAlsoPost] = useState(false), [destination,setDestination] = useState(''), [error,setError] = useState(''), [imageBusy,setImageBusy] = useState(false)
  const formId = 'add-event-form'
  return <Sheet title="Add event" className="event-form-sheet" returnFocus={opener} onClose={onClose} footer={<button type="submit" form={formId} disabled={imageBusy} className="primary-button event-save">Save</button>}><form id={formId} className="event-form" onSubmit={e => {
    e.preventDefault()
    const start = dateTimeIso(`${date}T${time}`,false), end = endDate || endTime ? dateTimeIso(`${endDate || date}T${endTime || time}`,false) : start ? new Date(Date.parse(start) + 3600000).toISOString() : null
    if (!start || !end) { setError('Choose a valid date and local time.'); return }
    setError(onCreate({ title, about, startsAt: start, endsAt: end, kind: kind === 'official' ? 'official' : 'group', groupId: kind === 'official' ? null : kind, link, image, creatorTimeZone: zone },banner,alsoPost ? kind === 'official' ? destination : kind : null) ?? '')
  }}>
    <EventImagePicker value={image} onChange={setImage} onBusy={setImageBusy}/>
    <label>Title<input name="title" aria-label="Title" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)}/></label>
    <div className="event-date-time"><label>Date<input aria-label="Date" required type="date" value={date} onChange={e => setDate(e.target.value)}/></label><label>Time (yours)<input aria-label="Time (yours)" required type="time" value={time} onChange={e => setTime(e.target.value)}/></label></div>
    <label>Link<input aria-label="Link" required type="url" placeholder="https://…" value={link} onChange={e => setLink(e.target.value)}/></label>
    <label>About<textarea aria-label="About" required maxLength={2000} value={about} onChange={e => setAbout(e.target.value)}/></label>
    {viewer.roles.includes('admin') && globalEventTarget({kind:kind === 'official' ? 'official' : 'group', groupId:kind}, groups) && <label className="event-form-switch"><span>Also put it in the banner</span><input aria-label="Also put it in the banner" role="switch" type="checkbox" checked={banner} onChange={e => setBanner(e.target.checked)}/></label>}
    <details className="event-more-options"><summary>More options</summary><div>
      <label>Event type<select aria-label="Event type" value={kind} onChange={e => { setKind(e.target.value); setBanner(false) }}>{viewer.roles.includes('admin') && <option value="official">Official</option>}{authorized.map(g => <option key={g.id} value={g.id}>Group · {g.name}</option>)}</select></label>
      <div className="event-date-time"><label>End date<input aria-label="End date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)}/></label><label>End time<input aria-label="End time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)}/></label></div><p className="event-duration-note">Defaults to one hour. Set an end time for a different duration.</p>
      <label className="event-form-switch"><span>Also post this to a feed</span><input role="switch" aria-label="Also post this to a feed" type="checkbox" checked={alsoPost} onChange={e => setAlsoPost(e.target.checked)}/></label>
      {alsoPost && <label>Announcement feed<select aria-label="Announcement feed" value={kind === 'official' ? destination : kind} onChange={e => setDestination(e.target.value)}>{kind === 'official' && <option value="">Feed</option>}{authorized.filter(g => kind === 'official' || g.id === kind).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
    </div></details>{error && <p role="alert" className="event-form-error">{error}</p>}
  </form></Sheet>
}
