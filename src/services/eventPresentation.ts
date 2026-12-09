import type { CalendarEvent } from '../types.ts'
import { validBannerImage } from './visualAssets.ts'

const bundledEventArt: Record<string,string> = {
  '/art/reference-live.jpg':'landing:row-xhq-live', '/art/reference-arena.jpg':'landing:row-arena',
  '/art/reference-forest.jpg':'space-xforest-cover', '/art/reference-santa.jpg':'event-secret-santa-banner',
  '/art/reference-vault.jpg':'event-road-to-xmas-door', '/art/xmas-door.jpg':'event-road-to-xmas-door',
}

/** Resolve bundled art and local uploads. External or unsafe URLs use the event preset. */
export function eventArtwork(event: Pick<CalendarEvent,'image'|'spaceId'|'kind'> & Partial<Pick<CalendarEvent,'title'>>): string {
  const {image} = event
  if (image && Object.hasOwn(bundledEventArt,image)) return bundledEventArt[image]
  if (image && image !== 'preset:pixel' && validBannerImage(image)) return image
  const title = event.title?.toLowerCase() ?? ''
  if (title.includes('road to x-mas') || (!title && event.spaceId === 'vault')) return 'event-road-to-xmas-door'
  if (title.includes('new at x-team')) return 'event-new-at-x-team'
  if (title.includes('secret santa')) return 'event-secret-santa-banner'
  if (title.includes('xforest') || event.spaceId === 'xforest') return 'space-xforest-cover'
  if (title.includes('xhq live')) return 'landing:row-xhq-live'
  if (title.includes('arena')) return 'landing:row-arena'
  return event.kind === 'group' ? 'event-pixel-tower-room' : 'event-pixel-clock-room'
}
export const eventArtworkPixelated = (name:string) => ['event-road-to-xmas-door','event-new-at-x-team','space-xforest-cover','event-pixel-clock-room','event-pixel-tower-room'].includes(name)
export function validEventImage(image: string): boolean {
  return !image || Object.hasOwn(bundledEventArt,image) || (image !== 'preset:pixel' && validBannerImage(image)) || /^https:\/\/[^/]+\.example(\/|$)/.test(image)
}
export const eventTime = (at: string, zone: string) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date(at))
export function eventTimeLines(event: Pick<CalendarEvent, 'startsAt' | 'endsAt'>, zone: string) {
  const date = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(event.startsAt))
  const duration = event.endsAt ? Math.round((Date.parse(event.endsAt) - Date.parse(event.startsAt)) / 60000) : null
  const length = duration ? ` · ${duration % 60 === 0 ? `${duration / 60} ${duration === 60 ? 'hour' : 'hours'}` : `${duration} min`}` : ''
  return { local: `${date} · ${eventTime(event.startsAt, zone)} your time`, utc: `${eventTime(event.startsAt, 'UTC')} UTC${length}` }
}
export function weekStart(day: string): number {
  const date = new Date(`${day}T12:00:00Z`)
  return date.getTime() - ((date.getUTCDay() + 6) % 7) * 86400000
}

const dayMs = 86_400_000
/** A complete Monday-first month with adjacent days for both displays. */
export function calendarMonth(day: string, offset = 0) {
  const source = new Date(day + 'T12:00:00Z')
  const first = Date.UTC(source.getUTCFullYear(), source.getUTCMonth() + offset, 1)
  const month = new Date(first)
  const start = first - ((month.getUTCDay() + 6) % 7) * dayMs
  const end = Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)
  return {
    key: month.toISOString().slice(0, 7),
    label: new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(month),
    days: Array.from({ length: Math.ceil((end - start + dayMs) / (7 * dayMs)) * 7 },
      (_, index) => new Date(start + index * dayMs).toISOString().slice(0, 10)),
  }
}
