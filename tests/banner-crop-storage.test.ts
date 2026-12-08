import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mockData } from '../src/mock/mockData.ts'
import {
  BANNER_CROPS_KEY, clearBannerCrops, readBannerCrops, restoreBannerCrop, saveBannerCrop,
} from '../src/services/bannerCropStorage.ts'

const seeds = mockData.banners
const beta = seeds.find(banner => banner.id === 'b2')!
const mobileFocal = { x: 80, y: 10 }
const desktopFocal = { x: 60, y: 0 }

function browserStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

test('reload restores both crop positions without restoring unrelated banner edits', () => {
  const storage = browserStorage()
  assert.ok(saveBannerCrop(seeds, { ...beta, title: 'Temporary title', desktopFocal }, storage))
  assert.ok(saveBannerCrop(seeds, { ...beta, mobileFocal }, storage))
  const restored = restoreBannerCrop(beta, readBannerCrops(storage))
  assert.deepEqual(restored, { ...beta, mobileFocal, desktopFocal })
  assert.deepEqual(JSON.parse(storage.getItem(BANNER_CROPS_KEY)!), {
    [beta.id]: { image: beta.image, mobileFocal, desktopFocal },
  })
  assert.ok(clearBannerCrops(storage))
  assert.strictEqual(restoreBannerCrop(beta, readBannerCrops(storage)), beta)
})

test('stored crops apply only to valid positions and the seeded artwork they belong to', () => {
  const storage = browserStorage()
  const differentImage = { ...beta, image: '/art/xmas-door.jpg', desktopFocal }
  assert.ok(saveBannerCrop(seeds, differentImage, storage))
  assert.ok(saveBannerCrop(seeds, { ...beta, id: 'temporary-banner', mobileFocal }, storage))
  assert.equal(storage.getItem(BANNER_CROPS_KEY), null)

  storage.setItem(BANNER_CROPS_KEY, JSON.stringify({
    [beta.id]: { image: beta.image, mobileFocal, desktopFocal: { x: 101, y: 0 } },
  }))
  const crops = readBannerCrops(storage)
  assert.deepEqual(restoreBannerCrop(beta, crops).mobileFocal, mobileFocal)
  assert.equal(restoreBannerCrop(beta, crops).desktopFocal, undefined)
  assert.strictEqual(restoreBannerCrop(differentImage, crops), differentImage)
  storage.setItem(BANNER_CROPS_KEY, '{malformed')
  assert.deepEqual(readBannerCrops(storage), {})
})
