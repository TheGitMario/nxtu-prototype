import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

const driver = process.env.NXTU_CHROME_DRIVER ??
  join(homedir(), '.codex/skills/design-taste-frontend/scripts/lib/cdp.mjs')
const { Browser } = await import(pathToFileURL(driver).href)
const output = resolve('docs/verification/batch2')
const base = '/nxtu-prototype/'
const dist = resolve('dist')
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp' }

assert.deepEqual(await readFile(join(dist, 'index.html')), await readFile(join(dist, '404.html')))
await mkdir(output, { recursive: true })
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const file = resolve(dist, path === base ? 'index.html' : path.slice(base.length))
  try {
    if (!path.startsWith(base) || !file.startsWith(dist + '/')) throw new Error('Outside preview')
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html' }).end(await readFile(join(dist, '404.html')))
  }
})
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}${base}`
const browser = await Browser.launch()
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

async function check(width, theme, reducedMotion) {
  const mobile = width === 390, height = mobile ? 844 : 900
  const page = await browser.newPage({ width, height, mobile, reducedMotion })
  const id = [width, theme, reducedMotion ? 'reduced' : 'normal'].join('-')
  const path = () => page.eval(() => location.pathname)
  const visible = selector => page.eval(selector => [...document.querySelectorAll(selector)].some(el => el.getClientRects().length), selector)
  const click = (selector, label) => page.eval(({selector,label}) => {
    const control = [...document.querySelectorAll(selector)].find(el => el.getClientRects().length && (!label || (el.querySelector('strong') ?? el).textContent.trim() === label))
    if (!control) throw Error('Missing visible control ' + selector + ' ' + (label ?? ''))
    control.focus({ preventScroll: true })
    control.click()
  }, { selector, label })
  async function wait(check, label) {
    for (let i = 0; i < 65; i++) {
      if (await check()) return
      await pause(35)
    }
    throw Error('Timed out: ' + label + ' at ' + await path())
  }
  const at = (route, selector) => wait(async () => await path() === base + route && await visible(selector), route + ' ' + selector)
  const scroll = () => page.eval(() => document.querySelector('.app-scroll').scrollTop)
  const switchRole = role => page.eval(role => {
    const select = document.querySelector('.devbar select')
    select.value = role
    select.dispatchEvent(new Event('change', { bubbles: true }))
  }, role)
  const capture = state => page.screenshot({ path: join(output, id + '-' + state + '.png'), format: 'png' })
  async function moveHistory(delta) {
    const entries = await page.send('Page.getNavigationHistory')
    await page.send('Page.navigateToHistoryEntry', { entryId: entries.entries[entries.currentIndex + delta].id })
  }
  const go = async (route, selector) => {
    await page.goto(url + route, { settleMs: 80 })
    await at(route, selector)
  }
  const press = async (type, key, code, windowsVirtualKeyCode) =>
    page.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode })

  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
      localStorage.setItem('nxtu-appearance', ${JSON.stringify(theme)});
      window.testErrors = [];
      addEventListener('error', event => testErrors.push(event.message));
      addEventListener('unhandledrejection', event => testErrors.push(String(event.reason)));
    ` })
    await go('', '#signin')
    assert.deepEqual(await page.eval(() => [
      innerWidth, innerHeight, document.documentElement.dataset.theme, matchMedia('(prefers-reduced-motion: reduce)').matches,
      document.querySelector('.hero-actions .open-roles').href, localStorage.getItem('nxtu-appearance'),
      !!document.querySelector('.theme-button'),
    ]), [width, height, 'dark', reducedMotion, 'https://jobs.x-team.com/', theme, false])
    assert.equal(await page.eval(() => getComputedStyle(document.querySelector('#signin')).transitionDuration), reducedMotion ? '0s' : '0.08s, 0.08s')
    assert.equal(await page.eval(() => document.documentElement.scrollWidth), width)
    await page.eval(mobile => window.scrollTo({
      top: mobile ? document.querySelector('.hero').offsetHeight + 16 : 16,
      behavior: 'instant',
    }), mobile)
    await wait(() => page.eval(() => document.querySelector('.landing-header').hasAttribute('data-away')), 'hide landing navigation on down scroll')
    await page.eval(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await wait(() => page.eval(() => !document.querySelector('.landing-header').hasAttribute('data-away')), 'show landing navigation on up scroll')
    await click('.landing-preview-bar button', 'Mobile')
    assert.equal(await page.eval(() => document.querySelector('.landing-preview').clientWidth), 390)
    await click('.landing-preview-bar button', 'Desktop')
    await pause(reducedMotion ? 0 : 1500)
    await capture('entrance')
    await go('candidate', '.candidate-content')
    assert.match(await page.eval(() => document.querySelector('main').innerText), /CANDIDATE SIGN-IN/)
    await capture('candidate')
    await moveHistory(-1)
    await at('', '#signin')
    await page.eval(() => document.querySelector('#signin').focus())
    assert.equal(await page.eval(() => getComputedStyle(document.activeElement).outlineStyle), 'solid')
    await press('keyDown', ' ', 'Space', 32)
    await pause(110)
    assert.equal(await page.eval(() => getComputedStyle(document.activeElement).transform), 'matrix(1, 0, 0, 1, 0, 5)')
    await press('keyUp', ' ', 'Space', 32)
    await at('feed', '[data-post-id="p02"]')
    assert.equal(await page.eval(() => document.documentElement.dataset.theme), theme)
    assert.deepEqual(await page.eval(() => [...document.querySelector('.devbar select').options].map(option => option.text)),
      ['Public Visitor','Member','Newcomer','Wizard','Recruiter','Vault team','Candidate','Space Maker','Admin'])

    await page.eval(() => { document.querySelector('.app-scroll').scrollTop = 760 })
    const offset = await scroll()
    assert.ok(offset > 500)
    await click(mobile ? '.mobile-bottom-nav [aria-label="Hub"]' : '.rail-nav-row', mobile ? undefined : 'Spaces')
    await at('spaces', '[data-space-id="vault"]')
    await click(mobile ? '.mobile-bottom-nav [aria-label="Feed"]' : '.header-wordmark')
    await at('feed', '[data-post-id="p02"]')
    assert.equal(await scroll(), offset)
    await moveHistory(-1)
    await at('spaces', '[data-space-id="vault"]')
    await click('[data-space-id="xforest"]')
    await at('spaces/xforest', '.forest-experience')
    await moveHistory(-1)
    await at('spaces', '[data-space-id="vault"]')
    await moveHistory(1)
    await at('spaces/xforest', '.forest-experience')
    await click('.space-back')
    await at('spaces', '[data-space-id="xforest"]')
    await click('.header-wordmark')
    await at('feed', '[data-post-id="p02"]')
    assert.equal(await scroll(), offset)

    await click(mobile ? '.mobile-bottom-nav [aria-label="Inbox"]' : '.header-inbox [aria-label="Inbox"]')
    await at('inbox', '.inbox-view')
    await moveHistory(-1)
    await at('feed', '[data-post-id="p02"]')
    assert.equal(await scroll(), offset)

    // The Vault opens from Feed's items menu. Its Back must restore Feed, even though /spaces is the direct-link fallback.
    await click('[aria-label="Your items"]')
    await click('button', 'Go to the Vault')
    await at('spaces/vault', '.vault-experience')
    await click('.space-back')
    await at('feed', '[data-post-id="p02"]')
    assert.equal(await scroll(), offset)

    await click('[data-post-id="p02"] .challenge-reply')
    await at('p/p02', '.thread-panel')
    await page.eval(async () => {
      await Promise.all(document.querySelector('.thread-panel').getAnimations().map(animation => animation.finished))
    })
    await capture('thread')
    await moveHistory(-1)
    await at('feed', '[data-post-id="p02"]')
    assert.equal(await scroll(), offset)
    assert.equal(await visible('.thread-panel'), false)
    await moveHistory(1)
    await at('p/p02', '.thread-panel')
    await press('keyDown', 'Escape', 'Escape', 27)
    await press('keyUp', 'Escape', 'Escape', 27)
    await at('feed', '[data-post-id="p02"]')

    await page.send('Browser.grantPermissions', { origin: new URL(url).origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] })
    await click('[data-post-menu="p02"]')
    await click('[role="menuitem"]', 'Copy link')
    await wait(async () => await page.eval(() => navigator.clipboard.readText()) === url + 'p/p02', 'post link in clipboard')
    const copied = await page.eval(() => navigator.clipboard.readText())
    if (mobile && theme === 'light' && !reducedMotion) {
      const fresh = await browser.newPage({ width, height, mobile })
      try {
        await fresh.goto(copied, { settleMs: 150 })
        assert.equal(await fresh.eval(() => document.querySelector('.thread-panel')?.getAttribute('aria-label')), 'Replies')
      } finally {
        await fresh.close()
      }
    }
    await page.goto(copied, { settleMs: 80 })
    await at('p/p02', '.thread-panel')
    await page.send('Page.reload')
    await at('p/p02', '.thread-panel')

    for (const [route, selector] of [['inbox','.inbox-view'],['calendar','.calendar-view'],['people','.people-directory'],['people/demo-rafa','.profile-page'],['spaces/vault','.vault-experience']]) {
      await go(route, selector)
    }
    await go('missing', '.entrance-panel')
    assert.match(await page.eval(() => document.querySelector('h1').innerText), /PAGE NOT FOUND/)
    await click('.entrance-action', 'Return to Feed')
    await at('feed', '[data-post-id="p02"]')

    for (const role of ['Newcomer', 'Wizard', 'Recruiter']) {
      await switchRole(role)
      await at('feed', '[data-post-id="p02"]')
    }
    await go('candidate', '.entrance-panel')
    assert.match(await page.eval(() => document.querySelector('h1').innerText), /PAGE NOT FOUND/)
    await switchRole('Candidate')
    await at('candidate', '.candidate-shell')
    assert.match(await page.eval(() => document.querySelector('h1').innerText), /HI LENA/i)
    await go('feed', '.entrance-panel')
    assert.equal(await visible('[data-post-id="p02"]'), false)
    await switchRole('Admin')
    await go('admin', '.admin-view')
    await switchRole('Space Maker')
    await at('sandbox', '.entrance-panel')
    assert.match(await page.eval(() => document.querySelector('main').innerText), /SPACE SANDBOX/)
    assert.equal(await visible('.devbar input'), false)
    await capture('sandbox')
    await click('button', '+ Add a space')
    const fields = {
      'Demo experience': 'Batch 2 sandbox build',
      'https://space.example/app': 'https://batch2.example/app',
      'https://space.example/cover.png': 'https://batch2.example/cover.png',
    }
    await page.eval(fields => {
      for (const [placeholder, value] of Object.entries(fields)) {
        const input = document.querySelector(`input[placeholder="${placeholder}"]`)
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }, fields)
    await click('button', 'Submit for engineer review')
    await wait(() => page.eval(() => document.querySelector('main').innerText.includes('Batch 2 sandbox build')), 'sandbox submission')
    for (const route of ['feed','inbox','people/demo-rafa','p/p02','candidate','admin','spaces/vault']) {
      await go(route, '.entrance-panel')
      assert.match(await page.eval(() => document.querySelector('h1').innerText), /PAGE NOT FOUND/)
      assert.equal(await page.eval(() => document.querySelectorAll('.app-scroll,.thread-panel,.admin-view').length), 0)
    }
    await switchRole('Public Visitor')
    await at('', '#signin')
    await click('#signin')
    await at('feed', '[data-post-id="p02"]')
    await page.eval(() => document.querySelector('.app-scroll').scrollTo({ top: 0, behavior: 'instant' }))
    await click(mobile ? 'button[aria-label="Open profile drawer"]' : 'button[aria-label="Your menu"]')
    await click('.account-signout button', 'Sign out')
    await at('', '#signin')
    assert.equal(await page.eval(() => sessionStorage.getItem('nxtu-preview-persona')), 'Public Visitor')
    assert.deepEqual(await page.eval(() => testErrors), [])
    return { width, height, theme, reducedMotion, feedScroll: offset, result: 'passed' }
  } finally {
    await page.close()
  }
}

try {
  assert.equal((await fetch(url + 'p/p02')).status, 404)
  const results = []
  for (const width of [390, 1440]) {
    for (const theme of ['light', 'dark']) {
      for (const reduced of [false, true]) {
        const result = await check(width, theme, reduced)
        results.push(result)
        console.log(JSON.stringify(result))
      }
    }
  }
  await writeFile(join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n')
} finally {
  await browser.close()
  server.close()
}
