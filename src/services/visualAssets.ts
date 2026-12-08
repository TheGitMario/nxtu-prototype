import type { Banner, BannerFocalPoint } from '../types.ts'

// Bundled workspace artwork only. No remote photos or member data.
export const bannerArtwork = [
  { value: '/art/xmas-door.jpg', label: 'Road to X-MAS · door artwork' },
  { value: '/art/watchman-tabs.jpg', label: 'Watchman · community artwork' },
  { value: '/art/watchman-original.png', label: 'Watchman · original character' },
] as const
export const galleryArtwork = ['/art/xmas-door.jpg', '/art/watchman-tabs.jpg', '/art/watchman-original.png']
export const MAX_BANNER_FILE = 5 * 1024 * 1024
export function validBannerImage(value: string): boolean {
  return value === 'preset:pixel' || bannerArtwork.some(a => a.value === value) ||
    (value.length <= Math.ceil(MAX_BANNER_FILE / 3) * 4 + 40 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value))
}
export function bannerImage(value?: string): string {
  return value && value !== 'preset:pixel' && validBannerImage(value) ? value : bannerArtwork[1].value
}

export type BannerFocalField = 'mobileFocal' | 'desktopFocal'

export function validBannerFocal(point: unknown): point is BannerFocalPoint {
  return !!point && typeof point === 'object' && 'x' in point && 'y' in point
    && [point.x, point.y].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100)
}

export function bannerFocal(banner: Banner, field: BannerFocalField): BannerFocalPoint {
  return banner[field] ?? (field === 'desktopFocal' && banner.image === bannerArtwork[2].value
    ? { x: 50, y: 35 } : { x: 65, y: 50 })
}
