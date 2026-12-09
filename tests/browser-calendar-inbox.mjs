import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'
import { build } from 'vite'

const driver = process.env.NXTU_CHROME_DRIVER ??
  join(homedir(), '.codex/skills/design-taste-frontend/scripts/lib/cdp.mjs')
const { Browser } = await import(pathToFileURL(driver).href)
const dist = await mkdtemp(join(tmpdir(), 'nxtu-calendar-inbox-'))
const base = '/nxtu-prototype/'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
const noEvents = 'nxtu-test-no-events'
const fixtures = resolve('src/mock/mockData.ts')

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (!url.pathname.startsWith(base)) { res.writeHead(404).end(); return }
  const path = resolve(dist, url.pathname.slice(base.length) || 'index.html')
  if (!path.startsWith(dist + '/')) { res.writeHead(404).end(); return }
  try {
    const content = await readFile(path)
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' }).end(content)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html' }).end(await readFile(join(dist, '404.html')))
  }
})

let browser
try {
  await build({
    logLevel: 'error',
    build: { outDir: dist },
    plugins: [{
      name: 'test-empty-calendar',
      transform(source, id) {
        if (id === fixtures) return source + `\nif (sessionStorage.getItem(${JSON.stringify(noEvents)})) upNext.length = 0;\n`
      },
    }],
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}${base}`
  browser = await Browser.launch()

  for (const width of [390, 1440]) {
    const mobile = width === 390
    const page = await browser.newPage({ width, height: mobile ? 844 : 900, mobile, reducedMotion: true })
    try {
      const calendar = '.topbar button[aria-label="Calendar"]'
      const inbox = (mobile ? '.mobile-bottom-nav' : '.topbar') + ' button[aria-label="Inbox"]'
      const path = route => base + route
      const group = 'groups/g-claude'
      const groupAddress = url + group + '?demo=1#group'
      const groupTab = '.group-tabs [role="tab"][id$="-Members"]'
      const click = selector => page.eval(selector => {
        const button = document.querySelector(selector)
        if (!button?.getClientRects().length) throw Error('Hidden or missing button ' + selector)
        button.focus({ preventScroll: true })
        button.click()
      }, selector)
      const waitForRoute = async (route, view) => {
        for (let attempt = 0; attempt < 60; attempt++) {
          const found = await page.eval(({ pathname, view }) =>
            location.pathname === pathname && !!document.querySelector(view)?.getClientRects().length,
            { pathname: path(route), view })
          if (found) return
          await pause(35)
        }
        assert.fail(`Expected ${route} with ${view}`)
      }
      const buttonState = () => page.eval(({ calendar, inbox, mobile }) => {
        const cal = document.querySelector(calendar)
        const mail = document.querySelector(inbox)
        return {
          calendar: cal.dataset.open === 'true',
          inbox: (mobile ? mail.getAttribute('aria-current') === 'page' : mail.dataset.open === 'true'),
          calendarColor: getComputedStyle(cal).backgroundColor,
          inboxColor: mobile ? getComputedStyle(mail).color : getComputedStyle(mail).backgroundColor,
        }
      }, { calendar, inbox, mobile })
      const assertGroupRestored = async (originalButtons, originalScroll) => {
        await waitForRoute(group, groupTab)
        assert.equal(await page.eval(() => location.href), groupAddress)
        assert.equal(await page.eval(selector => document.querySelector(selector).getAttribute('aria-selected'), groupTab), 'true')
        assert.equal(await page.eval(() => document.querySelector('.app-scroll').scrollTop), originalScroll)
        assert.deepEqual(await buttonState(), originalButtons)
      }

      await page.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `localStorage.setItem('nxtu-appearance', '${mobile ? 'light' : 'dark'}')`,
      })
      await page.goto(groupAddress, { settleMs: 100 })
      await waitForRoute(group, groupTab)
      await click(groupTab)
      const initialScroll = await page.eval(() => {
        const scroll = document.querySelector('.app-scroll')
        scroll.scrollTop = 140
        return scroll.scrollTop
      })
      const initial = await buttonState()
      assert.equal(initial.calendar, false)
      assert.equal(initial.inbox, false)

      for (const sequence of [[calendar], [inbox], [calendar, inbox], [inbox, calendar]]) {
        for (const selector of sequence) {
          const isCalendar = selector === calendar
          await click(selector)
          await waitForRoute(isCalendar ? 'calendar' : 'inbox', isCalendar ? '.calendar-view' : '.inbox-view')
          const state = await buttonState()
          assert.equal(state.calendar, isCalendar)
          assert.equal(state.inbox, !isCalendar)
          if (isCalendar) {
            assert.equal(state.calendarColor, 'rgb(255, 255, 255)')
            assert.equal(state.inboxColor, initial.inboxColor)
          } else {
            assert.equal(state.calendarColor, initial.calendarColor)
            assert.notEqual(state.inboxColor, initial.inboxColor)
            if (!mobile) assert.equal(state.inboxColor, 'rgb(255, 255, 255)')
          }
        }
        await click(sequence.at(-1))
        await assertGroupRestored(initial, initialScroll)
      }

      await click(calendar)
      await waitForRoute('calendar', '.calendar-view')
      await page.eval(() => history.back())
      await assertGroupRestored(initial, initialScroll)
      await page.eval(() => history.forward())
      await waitForRoute('calendar', '.calendar-view')
      await click(calendar)
      await assertGroupRestored(initial, initialScroll)

      await page.goto(url + 'people/demo-lucia', { settleMs: 100 })
      await waitForRoute('people/demo-lucia', '.profile-page')
      const posts = '.profile-tabs [role="tab"]:nth-child(2)'
      await click(posts)
      await click(calendar)
      await waitForRoute('calendar', '.calendar-view')
      await click(calendar)
      await waitForRoute('people/demo-lucia', '.profile-page')
      assert.equal(await page.eval(selector => document.querySelector(selector).getAttribute('aria-selected'), posts), 'true')

      await page.goto(url + 'inbox', { settleMs: 100 })
      await waitForRoute('inbox', '.inbox-view')
      await click(inbox)
      await waitForRoute('feed', '[data-post-id="p02"]')

      if (!mobile) {
        await page.goto(url + 'feed', { settleMs: 100 })
        await waitForRoute('feed', '.up-next-card')
        assert.ok(await page.eval(() => document.querySelectorAll('.up-next-card .event-row').length > 0))
        await page.eval(key => sessionStorage.setItem(key, '1'), noEvents)
        await page.goto(url + 'feed?empty', { settleMs: 100 })
        await waitForRoute('feed', '[data-post-id="p02"]')
        assert.equal(await page.eval(() => document.querySelector('.feed-rail, .up-next-card')), null)
        await click(calendar)
        await waitForRoute('calendar', '.calendar-view')
        assert.equal(await page.eval(() => document.querySelectorAll('.calendar-day-dot.has-events').length), 0)
      }
      assert.deepEqual(page.consoleErrors.filter(error => !error.includes('404')), [])
      console.log(`Calendar and Inbox toggle checks passed at ${width}px`)
    } finally {
      await page.close()
    }
  }
} finally {
  await browser?.close()
  server.close()
  await rm(dist, { recursive: true, force: true })
}
