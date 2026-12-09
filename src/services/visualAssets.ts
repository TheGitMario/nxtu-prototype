import type { Banner, BannerFocalPoint } from '../types.ts'

// Bundled workspace artwork only. No remote photos or member data.
export const bannerArtwork = [
  { value: 'event-road-to-xmas-door', label: 'Road to X-MAS · door artwork' },
  { value: '/art/watchman-tabs.jpg', label: 'Watchman · community artwork' },
  { value: 'event-new-at-x-team', label: 'New at X-Team · pixel art hall' },
] as const
const legacyArt: Record<string,string> = {
  '/art/xmas-door.jpg':'event-road-to-xmas-door',
  '/art/watchman-original.png':'event-new-at-x-team',
}
export const galleryArtwork: string[] = bannerArtwork.map(art => art.value)
export const MAX_BANNER_FILE = 5 * 1024 * 1024
export function validBannerImage(value: string): boolean {
  return value === 'preset:pixel' || Object.hasOwn(legacyArt,value) || bannerArtwork.some(a => a.value === value) ||
    (value.length <= Math.ceil(MAX_BANNER_FILE / 3) * 4 + 40 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value))
}
export function bannerImage(value?: string): string {
  return value && value !== 'preset:pixel' && validBannerImage(value) ? (Object.hasOwn(legacyArt,value) ? legacyArt[value] : value) : bannerArtwork[1].value
}

export type BannerFocalField = 'mobileFocal' | 'desktopFocal'

export function validBannerFocal(point: unknown): point is BannerFocalPoint {
  return !!point && typeof point === 'object' && 'x' in point && 'y' in point
    && [point.x, point.y].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100)
}

export function bannerFocal(banner: Banner, field: BannerFocalField): BannerFocalPoint {
  return banner[field] ?? (field === 'desktopFocal' && bannerImage(banner.image) === bannerArtwork[2].value
    ? { x: 50, y: 35 } : { x: 65, y: 50 })
}
