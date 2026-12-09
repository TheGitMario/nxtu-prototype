import type { Banner, BannerFocalPoint } from '../types.ts'
import { bannerArtwork, bannerImage, validBannerFocal, validBannerImage } from './visualAssets.ts'

export const BANNER_CROPS_KEY = 'nxtu-banner-crops-v1'

type CropStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
interface SavedCrop {
  image: string
  mobileFocal?: BannerFocalPoint
  desktopFocal?: BannerFocalPoint
}
type SavedCrops = Record<string, SavedCrop>

export function readBannerCrops(storage?: Pick<CropStorage, 'getItem'>): SavedCrops {
  try {
    const stored: unknown = JSON.parse((storage ?? window.localStorage).getItem(BANNER_CROPS_KEY) ?? '{}')
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {}
    const crops: [string, SavedCrop][] = []
    for (const [id, crop] of Object.entries(stored)) {
      if (!crop || typeof crop !== 'object' || typeof crop.image !== 'string' || !validBannerImage(crop.image) || !bannerArtwork.some(art => art.value === bannerImage(crop.image))) continue
      const mobileFocal = validBannerFocal(crop.mobileFocal) ? crop.mobileFocal : undefined
      const desktopFocal = validBannerFocal(crop.desktopFocal) ? crop.desktopFocal : undefined
      if (mobileFocal || desktopFocal) crops.push([id, { image: bannerImage(crop.image), mobileFocal, desktopFocal }])
    }
    return Object.fromEntries(crops)
  } catch {
    return {}
  }
}

export function restoreBannerCrop(banner: Banner, crops: SavedCrops): Banner {
  const saved = crops[banner.id]
  if (saved?.image !== bannerImage(banner.image)) return banner
  return {
    ...banner,
    mobileFocal: saved.mobileFocal ?? banner.mobileFocal,
    desktopFocal: saved.desktopFocal ?? banner.desktopFocal,
  }
}

export function saveBannerCrop(seeded: readonly Banner[], banner: Banner, storage?: Pick<CropStorage, 'getItem' | 'setItem'>): boolean {
  const original = seeded.find(row => row.id === banner.id)
  const image = bannerImage(banner.image)
  // Only the seed and its original artwork are available on the next load.
  if (!original || image !== bannerImage(original.image)) return true
  const { mobileFocal, desktopFocal } = banner
  if (!mobileFocal && !desktopFocal) return true

  try {
    const target = storage ?? window.localStorage
    const crops = readBannerCrops(target)
    const previous = crops[banner.id]?.image === image ? crops[banner.id] : undefined
    const saved = {
      image,
      mobileFocal: mobileFocal ?? previous?.mobileFocal,
      desktopFocal: desktopFocal ?? previous?.desktopFocal,
    }
    target.setItem(BANNER_CROPS_KEY, JSON.stringify({ ...crops, [banner.id]: saved }))
    return true
  } catch {
    return false
  }
}

export function clearBannerCrops(storage?: Pick<CropStorage, 'removeItem'>): boolean {
  try {
    const target = storage ?? window.localStorage
    target.removeItem(BANNER_CROPS_KEY)
    return true
  } catch {
    return false
  }
}
