import { useId } from 'react'
import type { CalendarEvent } from '../types.ts'
import { CheckIcon } from './icons.tsx'
/** The same event rows are used in the Home sidebar and the Calendar page. RSVP is local demo state. */
export default function UpNext({ events, going, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone, eventCounts, onToggle, onOpenCalendar }: {
  timeZone?: string; events: CalendarEvent[]; going: Record<string, boolean>; eventCounts: Record<string, number>
  onToggle(id: string): void; onOpenCalendar?(): void
}) {
  const titleId = useId()
  return <section aria-labelledby={titleId} className="wg up-next-card rounded-2xl border border-line bg-card p-4">
    <div className="mb-2 flex items-center justify-between gap-3"><h2 id={titleId} className="text-xl">Up next</h2>{onOpenCalendar && <button type="button" onClick={onOpenCalendar} className="text-xs font-semibold text-accent">Open calendar</button>}</div>
    <ul className="divide-y divide-line-soft">{events.map(event => {
      const date = new Date(event.startsAt)
      const month = date.toLocaleString('en', { month: 'short', timeZone })
      return <li key={event.id} className="event-row flex items-center gap-2 py-2.5">
        <span aria-hidden="true" className="event-thumbnail grid size-11 shrink-0 place-content-center rounded-xl bg-line-soft text-center"><span className="font-label text-[9px] uppercase text-muted">{month}</span><span className="font-title text-xl leading-6">{date.toLocaleString('en', { day: 'numeric', timeZone })}</span></span>
        <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold leading-snug">{event.title}</p><p className="rail-event-meta"><time dateTime={event.startsAt}>{date.toLocaleString('en',{weekday:'short',timeZone})} · {date.toLocaleTimeString('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'})}</time><span> · {eventCounts[event.id] ?? event.goingCount} going</span></p></div>
        <button type="button" aria-pressed={!!going[event.id]} aria-label={`${going[event.id] ? 'Cancel RSVP' : "I’m in"} for ${event.title}`} onClick={() => onToggle(event.id)} className={`event-rsvp shrink-0 ${going[event.id] ? 'going-button' : 'primary-button'}`}>{going[event.id] ? <><CheckIcon size={12} />Going</> : 'I’m in'}</button>
      </li>
    })}</ul>
  </section>
}
