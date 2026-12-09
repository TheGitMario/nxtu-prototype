import { isAdministrator } from '../services/permissions'
import ReleaseImage from './ReleaseImage'
import { createPortal } from 'react-dom'
import { useContext, useState } from 'react'
import { globalEventTarget, type ScheduledPost } from '../services/socialState'
import type { CalendarEvent, Group, Person, Preferences, Profile } from '../types'
import { DEMO_NOW } from '../services/feedLogic'
import { canReadGroup, eventLinkVisible, isClosed, localDay, manages, type EventDraft } from '../services/community'
import { calendarMonth, eventArtwork, eventArtworkPixelated, eventTime, eventTimeLines } from '../services/eventPresentation'
import { dateTimeIso } from '../services/scheduling'
import { isGoing, type Attendance } from '../services/attendance'
import { ProfileNavigation } from './profileNavigation'
import Sheet from './Sheet'
import Avatar from './Avatar'
import EventImagePicker from './EventImagePicker'
import { CalendarIcon, ClockIcon, LinkIcon, PlusIcon } from './icons'

export interface EventProps { initialEventId?: string; events: CalendarEvent[]; groups: Group[]; viewer: Person; people: Person[]; profiles: Profile[]; attendance: Attendance; counts: Record<string, number>; zone: string; onToggle(id: string): void; onAddCalendar(id: string): void; onSpace(id: string, opener: HTMLElement): void }
const kindBadge = (event: CalendarEvent) => <span className={`event-kind ${event.kind}`}>{event.kind === 'official' ? 'Official' : 'Group'}</span>
function EventArtwork({event}: {event: CalendarEvent}) {
  const [failed,setFailed] = useState(false)
  const art = failed ? eventArtwork({kind:event.kind}) : eventArtwork(event)
  const landing = art.startsWith('landing:')
  return <ReleaseImage name={landing ? art.slice(8) : art} landing={landing} alt=""
    className={eventArtworkPixelated(art) ? 'pixel-art' : undefined} onError={() => setFailed(true)}/>
}

export function EventList(props: EventProps & { showDay?: boolean; groupCreate?: { group: Group; onCreate(draft:EventDraft,banner:boolean,announcement?:string|null):string|null } }) {
  const [selected, setSelected] = useState<{ id: string; opener: HTMLElement | null } | null>(() => props.initialEventId && props.events.some(e => e.id === props.initialEventId) ? { id: props.initialEventId, opener: document.activeElement as HTMLElement } : null)
  const current = props.events.find(e => e.id === selected?.id)
  const [form,setForm] = useState<HTMLElement|null>(null)
  const canCreate = props.groupCreate && manages(props.groupCreate.group,props.viewer) && !isClosed(props.groupCreate.group)
  return <>{canCreate && <button type="button" className="calendar-create mb-3" onClick={e => setForm(e.currentTarget)}><PlusIcon size={16}/>Add group event</button>}
    {form && props.groupCreate && createPortal(<EventForm {...props} groups={[props.groupCreate.group]} groupOnly opener={form} onClose={() => setForm(null)}
      onCreate={(draft,banner,announcement) => {
        const error=props.groupCreate!.onCreate(draft,banner,announcement)
        if (!error) setForm(null)
        return error
      }}/>, document.querySelector('[data-ui]') ?? document.body)}
    <ul className="flex flex-col gap-3">{props.events.map(event => {
    const going = isGoing(event, props.attendance, props.viewer.uid), closed = event.groupId ? props.groups.some(g => g.id === event.groupId && isClosed(g)) : false
    const added = props.attendance[props.viewer.uid]?.[event.id]?.addedToCalendar
    return <li key={event.id} className="calendar-event">
      <button type="button" className="event-artwork" aria-label={`View ${event.title}`} onClick={e => setSelected({ id: event.id, opener: e.currentTarget })}><EventArtwork event={event}/></button>
      <div className="event-summary"><div className="event-title-line"><button type="button" className="event-title" onClick={e => setSelected({ id: event.id, opener: e.currentTarget })}>{event.title}</button>{' '}{kindBadge(event)}</div>
        <p className="event-meta">{props.showDay && new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',timeZone:props.zone}).format(new Date(event.startsAt)) + ' · '}{eventTime(event.startsAt, props.zone)} · {event.kind === 'group' ? props.groups.find(g => g.id === event.groupId)?.name ?? 'Group' : `${props.counts[event.id]} going`}</p>
        {going && <button type="button" className="event-calendar-link" aria-pressed={!!added} onClick={() => props.onAddCalendar(event.id)}><CalendarIcon size={14}/>{added ? 'Added to my calendar' : 'Add to my calendar'}</button>}
        {closed && <p className="mt-1 text-xs text-muted">Group closed · RSVP is read only.</p>}
      </div><button type="button" disabled={closed} aria-pressed={going} aria-label={`${going ? 'Cancel RSVP' : 'I’m in'} for ${event.title}`} className={`event-rsvp ${going ? 'going-button' : 'primary-button'}`} onClick={() => props.onToggle(event.id)}>{going ? '✓ In' : 'I’m in'}</button>
    </li>
  })}</ul>{!props.events.length && <p className="calendar-empty">Nothing on this day.</p>}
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
    {event.spaceId && <button type="button" className="event-open-space" onClick={e => { onClose(); props.onSpace(event.spaceId!, opener ?? e.currentTarget) }}>Open {event.spaceId === 'vault' ? 'The Vault' : `the ${spaceNames[event.spaceId] ?? 'connected'}`} Space ›</button>}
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
  const today = localDay(new Date(DEMO_NOW).toISOString(), props.zone)
  const initial = props.events.find(event => event.id === props.initialEventId)
  const [day, setDay] = useState(initial ? localDay(initial.startsAt, props.zone) : today)
  const [monthDay, setMonthDay] = useState(day)
  const [form, setForm] = useState<HTMLElement | null>(null)
  const [selected, setSelected] = useState<{ id: string; opener: HTMLElement } | null>(null)
  const month = calendarMonth(monthDay)
  const moveMonth = (direction: number) => {
    const first = calendarMonth(monthDay, direction).key + '-01'
    setMonthDay(first)
    setDay(first)
  }
  const dates = new Map<string, CalendarEvent[]>()
  for (const event of props.events) {
    const key = localDay(event.startsAt, props.zone)
    dates.set(key, [...(dates.get(key) ?? []), event])
  }
  const selectedEvents = dates.get(day) ?? []
  const coming = props.events.filter(event => localDay(event.startsAt, props.zone) > day).slice(0, 3)
  const detail = selected && props.events.find(event => event.id === selected.id)
  const currentMonthHasEvents = [...dates.keys()].some(date => date.startsWith(month.key))
  const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'))
  const dayTitle = weekday + ' ' + Number(day.slice(-2))
  return <section className="calendar-view month-calendar" aria-label="Calendar">
    <header className="calendar-heading">
      <div><h1 className="screen-title">Calendar</h1><p className="fr-k" title={props.zone}>{zoneLabel(props.zone)}</p></div>
      {isAdministrator(props.viewer) && <button type="button" className="fr-btn gh sm calendar-create" onClick={event => setForm(event.currentTarget)}><PlusIcon size={16}/>Add event</button>}
        <div className="month-toolbar">
          <button type="button" className="fr-btn neu sm" onClick={() => { setMonthDay(today); setDay(today) }}>Today</button>
          <div className="month-navigation">
            <button type="button" className="key" aria-label="Previous month" onClick={() => moveMonth(-1)}>‹</button>
            <h2 aria-live="polite">{month.label}</h2>
            <button type="button" className="key" aria-label="Next month" onClick={() => moveMonth(1)}>›</button>
          </div>
        </div>
    </header>
    <div className="month-calendar-layout">
      <div>
        <div key={month.key} className="month-grid" aria-label={month.label}>
          {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name => <div key={name} className="month-weekday">{name}</div>)}
          {month.days.map(date => {
            const events = dates.get(date) ?? []
            const inMonth = date.startsWith(month.key)
            return <div key={date} className="month-cell" data-selected={date === day} data-today={date === today} data-adjacent={!inMonth}>
              <button type="button" className="month-day-key" aria-current={date === today ? 'date' : undefined}
                aria-pressed={date === day} aria-label={date + (events.length ? `, ${events.length} events` : '')}
                onClick={() => { setDay(date); if (!inMonth) setMonthDay(date) }}>
                <span>{Number(date.slice(-2))}</span><span aria-hidden="true" className={`calendar-day-dot ${events.length && inMonth ? 'has-events' : ''}`} />
              </button>
              {inMonth && <div className="month-chips">{events.slice(0, 2).map(event => {
                const going = isGoing(event, props.attendance, props.viewer.uid)
                return <button key={event.id} type="button" data-kind={going ? 'going' : event.kind}
                  title={event.title} onClick={e => { setDay(date); setSelected({ id: event.id, opener: e.currentTarget }) }}>{going ? '✓ ' : ''}{event.title}</button>
              })}{events.length > 2 && <button type="button" onClick={() => setDay(date)}>+{events.length - 2} more</button>}</div>}
            </div>
          })}
        </div>
        <p className="month-legend"><span data-kind="official">Official</span><span data-kind="group">Group</span><span data-kind="going">✓ You’re in</span></p>
        {!currentMonthHasEvents && <p role="status" className="calendar-empty">Nothing on this month’s calendar. Use the Google Calendar switch to keep up with new events.</p>}
      </div>
      <aside className="month-agenda">
        <label className="calendar-sync"><CalendarIcon size={22}/><span className="calendar-sync-copy"><strong>Every event in my Google Calendar</strong><small>One switch. Invites come with the link.</small></span><input aria-label="Every event in my Google Calendar" title="Simulated in this prototype" role="switch" type="checkbox" checked={props.preferences.allEventsToGoogle} onChange={e => props.onPreference(e.target.checked)}/></label>
        <section className="calendar-day is-active" data-date={day} aria-label={day} key={day}>
          <h2 className="calendar-day-heading">{dayTitle}{day === today ? ' · Today' : ''}</h2>
          <div className="calendar-day-events"><EventList {...props} initialEventId={day === (initial && localDay(initial.startsAt, props.zone)) ? initial?.id : undefined} events={selectedEvents}/></div>
        </section>
        {!!coming.length && <section className="month-upcoming"><h2>Coming up</h2><EventList {...props} showDay initialEventId={undefined} events={coming}/></section>}
        <p className="text-xs text-muted">Scheduled posts live in Your menu › Scheduled posts.</p>
        {!!props.scheduled?.length && <button type="button" className="calendar-scheduled-link" onClick={props.onScheduled}>Manage scheduled posts · {props.scheduled.length}</button>}
      </aside>
    </div>
    {detail && selected && createPortal(<EventDetail {...props} event={detail} opener={selected.opener} onClose={() => setSelected(null)}/>, document.querySelector('[data-ui]') ?? document.body)}
    {form && createPortal(<EventForm {...props} opener={form} onClose={() => setForm(null)} onCreate={(draft,banner,announcement) => {
      const error = props.onCreate(draft,banner,announcement)
      if (!error) {
        const date = localDay(draft.startsAt, props.zone)
        setForm(null); setDay(date); setMonthDay(date)
      }
      return error
    }}/>, document.querySelector('[data-ui]') ?? document.body)}
  </section>
}
function EventForm({ viewer, groups, zone, opener, onClose, onCreate, groupOnly = false }: EventProps & { groupOnly?:boolean; opener: HTMLElement; onClose(): void; onCreate(draft: EventDraft, banner: boolean, announcement?: string | null): string | null }) {
  const authorized = groups.filter(g => manages(g,viewer) && !isClosed(g) && canReadGroup(g,viewer))
  const [title,setTitle] = useState(''), [about,setAbout] = useState(''), [date,setDate] = useState(''), [time,setTime] = useState('09:00'), [endDate,setEndDate] = useState(''), [endTime,setEndTime] = useState(''), [kind,setKind] = useState(!groupOnly && isAdministrator(viewer) ? 'official' : authorized[0]?.id ?? ''), [link,setLink] = useState(''), [image,setImage] = useState(''), [banner,setBanner] = useState(false), [alsoPost,setAlsoPost] = useState(false), [destination,setDestination] = useState(''), [error,setError] = useState(''), [imageBusy,setImageBusy] = useState(false)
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
    {isAdministrator(viewer) && globalEventTarget({kind:kind === 'official' ? 'official' : 'group', groupId:kind}, groups) && <label className="event-form-switch"><span>Also put it in the banner</span><input aria-label="Also put it in the banner" role="switch" type="checkbox" checked={banner} onChange={e => setBanner(e.target.checked)}/></label>}
    <details className="event-more-options"><summary>More options</summary><div>
      <label>Event type<select aria-label="Event type" value={kind} onChange={e => { setKind(e.target.value); setBanner(false) }}>{!groupOnly && isAdministrator(viewer) && <option value="official">Official</option>}{authorized.map(g => <option key={g.id} value={g.id}>Group · {g.name}</option>)}</select></label>
      <div className="event-date-time"><label>End date<input aria-label="End date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)}/></label><label>End time<input aria-label="End time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)}/></label></div><p className="event-duration-note">Defaults to one hour. Set an end time for a different duration.</p>
      <label className="event-form-switch"><span>Also post this to a feed</span><input role="switch" aria-label="Also post this to a feed" type="checkbox" checked={alsoPost} onChange={e => setAlsoPost(e.target.checked)}/></label>
      {alsoPost && <label>Announcement feed<select aria-label="Announcement feed" value={kind === 'official' ? destination : kind} onChange={e => setDestination(e.target.value)}>{kind === 'official' && <option value="">Feed</option>}{authorized.filter(g => kind === 'official' || g.id === kind).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
    </div></details>{error && <p role="alert" className="event-form-error">{error}</p>}
  </form></Sheet>
}
