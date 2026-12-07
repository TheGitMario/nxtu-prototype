import type { CalendarEvent } from '../types.ts'
import { validBannerImage } from './visualAssets.ts'

const bundledEventArt = ['/art/reference-live.jpg', '/art/reference-arena.jpg', '/art/reference-forest.jpg', '/art/reference-santa.jpg', '/art/reference-vault.jpg']
/** Presets and fictional URLs are metadata, never browser image sources. */
export function eventArtwork(event: Pick<CalendarEvent, 'image' | 'spaceId' | 'kind'>): string {
  if (event.image && event.image !== 'preset:pixel' && (bundledEventArt.includes(event.image) || validBannerImage(event.image))) return event.image
  return event.spaceId === 'vault' ? '/art/xmas-door.jpg' : event.kind === 'group' ? '/art/reference-arena.jpg' : '/art/reference-live.jpg'
}
export function validEventImage(image: string): boolean {
  return !image || bundledEventArt.includes(image) || (image !== 'preset:pixel' && validBannerImage(image)) || /^https:\/\/[^/]+\.example(\/|$)/.test(image)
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
