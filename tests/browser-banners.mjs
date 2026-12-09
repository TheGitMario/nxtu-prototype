// Run against the local app with node tests/browser-banners.mjs [base URL].
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const driver = process.env.NXTU_CHROME_DRIVER ??
  join(homedir(), '.codex/skills/design-taste-frontend/scripts/lib/cdp.mjs')
const { Browser } = await import(pathToFileURL(driver).href)
const url = new URL('feed', process.argv[2] ?? 'http://127.0.0.1:5173/')
const screenshots = process.env.NXTU_BANNER_SCREENSHOTS
if (screenshots) await mkdir(screenshots, { recursive: true })

const browser = await Browser.launch()
const beta = '.banner-carousel article[aria-label$=": NXTU beta test"]'
const preview = '.banner-preview-frame .hero-picture'
const mobileBreakpoint = 639

async function check(width, theme) {
  const mobile = width <= mobileBreakpoint
  const page = await browser.newPage({ width, height: mobile ? 844 : 900, mobile, reducedMotion: true })
  const click = selector => page.eval(selector => document.querySelector(selector).click(), selector)
  const position = selector => page.eval(selector => getComputedStyle(document.querySelector(selector)).objectPosition, selector)
  const feedPicture = beta + ' .hero-picture'
  const matchMode = mobile ? 'Mobile' : 'Desktop'
  const otherMode = mobile ? 'Desktop' : 'Mobile'
  const capture = name => screenshots && page.screenshot({ path: join(screenshots, `${width}-${theme}-${name}.png`), format: 'png' })

  async function assertArtwork(selector, count) {
    const styles = await page.eval(selector => [...document.querySelectorAll(selector)].map(image => {
      const art = getComputedStyle(image)
      const card = image.closest('article')
      const backing = getComputedStyle(card)
      const scrim = getComputedStyle(card, '::after')
      return { backing: backing.backgroundColor, backingImage: backing.backgroundImage, opacity: art.opacity, blend: art.mixBlendMode, filter: art.filter, scrim: scrim.backgroundImage, inset: parseFloat(scrim.right) }
    }), selector)
    assert.equal(styles.length, count)
    for (const art of styles) {
      assert.equal(art.opacity, '1')
      assert.equal(art.blend, 'normal')
      assert.equal(art.filter, 'none')
      assert.equal(art.backingImage, 'none')
      const backing = art.backing.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
      assert.ok(backing && backing[1] === backing[2] && backing[2] === backing[3], art.backing)
      const stops = [...art.scrim.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)]
      assert.ok(stops.length > 0 && stops.every(([, red, green, blue]) => red === green && green === blue), art.scrim)
      assert.ok(art.inset > 0, 'the scrim should leave an area of artwork untouched')
    }
  }

  async function waitFor(selector) {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (await page.eval(selector => !!document.querySelector(selector), selector)) return
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    assert.fail('Missing ' + selector)
  }

  async function openEditor() {
    await click('button[aria-label="Edit banner"]')
    await click('[role="menuitem"]')
    await waitFor('.focal-box')
  }

  const selectSize = label => page.eval(label => [...document.querySelectorAll('.preview-heading button')]
    .find(button => button.textContent === label).click(), label)

  async function dragToEdge(edge) {
    const { x, y, dy } = await page.eval(async edge => {
      const box = document.querySelector('.focal-box')
      // The size control reflows the live preview and its safe zone.
      const paint = () => new Promise(requestAnimationFrame)
      await paint()
      await paint()
      box.scrollIntoView({ block: 'center', behavior: 'instant' })
      await paint()
      const rect = box.getBoundingClientRect()
      const surface = box.parentElement.getBoundingClientRect()
      const dy = edge === 'top' ? surface.top - rect.top - 3 : surface.bottom - rect.bottom + 3
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, dy }
    }, edge)
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 })
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y: y + dy * fraction, buttons: 1 })
    }
    await page.eval(() => new Promise(requestAnimationFrame))
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y: y + dy, button: 'left', buttons: 0, clickCount: 1 })
  }

  try {
    await page.send('Storage.clearDataForOrigin', { origin:url.origin, storageTypes:'local_storage' })
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('nxtu-appearance', ${JSON.stringify(theme)})`,
    })
    await page.goto(url.href)
    await waitFor(feedPicture)
    assert.deepEqual(await page.eval(() => [innerWidth, document.documentElement.dataset.theme]), [width, theme])
    await page.eval(() => {
      const role = document.querySelector('.devbar select')
      role.value = 'Admin'
      role.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await assertArtwork('.banner-carousel .hero-picture', 3)
    await click('[aria-label="Banner 2 of 3"]')
    const before = await position(feedPicture)
    assert.equal(before, '65% 50%')
    await openEditor()
    await selectSize(matchMode)
    await page.eval(async () => { await document.fonts.ready })
    await assertArtwork(preview, 1)
    assert.equal(await page.eval(() => document.querySelector('.focal-box span').textContent), `${matchMode} safe zone`)
    await page.eval(() => document.querySelector('.banner-carousel').scrollIntoView({ block: 'center' }))
    await capture('before')

    const geometry = await page.eval(({ preview, feedPicture }) => {
      const image = document.querySelector(preview)
      const feed = document.querySelector(feedPicture)
      const full = document.querySelector('.focal-surface img')
      const box = document.querySelector('.focal-box')
      return {
        card: [image.clientWidth, image.clientHeight],
        feed: [feed.clientWidth, feed.clientHeight],
        boxHeight: parseFloat(box.style.height) / 100,
        expectedHeight: Math.min(1, (full.naturalWidth / full.naturalHeight) / (image.clientWidth / image.clientHeight)),
      }
    }, { preview, feedPicture })
    assert.deepEqual(geometry.card, geometry.feed)
    assert.ok(geometry.boxHeight < 1, 'fixture must have vertical overflow to test the crop')
    assert.ok(Math.abs(geometry.boxHeight - geometry.expectedHeight) < 0.0001)

    await dragToEdge('top')
    assert.equal(await position(preview), '65% 0%')
    assert.equal(await page.eval(() => document.querySelector('.focal-box').style.top), '0%')

    await selectSize(otherMode)
    assert.equal(await page.eval(() => document.querySelector('.focal-box span').textContent), `${otherMode} safe zone`)
    assert.equal(await position(preview), '65% 50%')
    await dragToEdge('bottom')
    assert.equal(await position(preview), '65% 100%')
    await selectSize(matchMode)
    assert.equal(await position(preview), '65% 0%')
    await capture('editor')
    await click('.banner-save-actions .primary-button')
    assert.equal(await position(feedPicture), '65% 0%')
    await page.eval(() => document.querySelector('.banner-carousel').scrollIntoView({ block: 'center' }))
    await capture('beta-feed')

    if (width === 390 || width === 1440) {
      await page.setViewport({ width: mobile ? 1440 : 390, height: mobile ? 900 : 844, mobile: !mobile })
      assert.equal(await position(feedPicture), '65% 100%')
      await page.setViewport({ width, height: mobile ? 844 : 900, mobile })
      await click('[aria-label="Banner 2 of 3"]')
      assert.equal(await position(feedPicture), '65% 0%')
    }

    await openEditor()
    await selectSize(otherMode)
    assert.equal(await position(preview), '65% 100%')
    await selectSize(matchMode)
    assert.equal(await position(preview), '65% 0%')
    await selectSize('Mobile')
    const mobileY = mobile ? 0 : 100
    // Replace the artwork through the real file picker with a wide, saturated test image.
    await page.eval(async () => {
      const canvas = document.createElement('canvas')
      canvas.width = 600
      canvas.height = 150
      const context = canvas.getContext('2d')
      context.fillStyle = '#311685'
      context.fillRect(0, 0, 600, 150)
      context.fillStyle = '#186de7'
      context.fillRect(300, 12, 300, 126)
      const image = await new Promise(resolve => canvas.toBlob(resolve))
      const files = new DataTransfer()
      files.items.add(new File([image], 'custom-banner.png', { type: 'image/png' }))
      const input = document.querySelector('[aria-label="Replace banner image"]')
      input.files = files.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await waitFor('.focal-surface img[src^="data:"] + .focal-box')
    assert.ok(await page.eval(() => parseFloat(document.querySelector('.focal-box').style.width) < 100))
    assert.equal(await page.eval(() => document.querySelector('.focal-box').style.height), '100%')
    await page.eval(() => document.querySelector('.focal-box').focus())
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', modifiers: 8 })
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' })
    assert.equal(await position(preview), `75% ${mobileY}%`)
    await click('.banner-save-actions .primary-button')
    assert.ok(await page.eval(selector => document.querySelector(selector).src.startsWith('data:'), feedPicture))
    await assertArtwork(feedPicture, 1)
    assert.equal(await position(feedPicture), mobile ? '75% 0%' : '65% 0%')
    await capture('custom-feed')

    if (width === 430) {
      await click('button[aria-label="Edit banner"]')
      await click('[role="menuitem"]:last-of-type')
      await waitFor('.admin-banner-list')
      await page.eval(() => {
        const row = [...document.querySelectorAll('.admin-banner-list li')]
          .find(item => item.querySelector('h3')?.textContent === 'NXTU beta test')
        row.querySelector('.admin-text-action').click()
      })
      await waitFor('[role="dialog"] .focal-box')
      assert.equal(await position(preview), `75% ${mobileY}%`)
      await page.eval(() => document.querySelector('.focal-box').focus())
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', modifiers: 8 })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown' })
      await click('.banner-save-actions .primary-button')
      await page.eval(() => { history.back() })
      await waitFor(feedPicture)
      assert.equal(await position(feedPicture), '75% 10%')
    }
    console.log(`Chrome ${width}px ${theme}: safe-zone save, Feed crop, seed and custom artwork passed`)
  } finally {
    await page.close()
  }
}

try {
  for (const width of [390, 1440]) {
    for (const theme of ['light', 'dark']) await check(width, theme)
  }
  await check(430, 'light')
  await check(620, 'light')
  await check(1024, 'light')
} finally {
  await browser.close()
}
