import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

const driver = process.env.NXTU_CHROME_DRIVER ?? join(homedir(), '.codex/skills/design-taste-frontend/scripts/lib/cdp.mjs')
const { Browser } = await import(pathToFileURL(driver).href)
const base = '/nxtu-prototype/'
const dist = resolve('dist')
const out = resolve(process.env.NXTU_SCREENSHOTS || 'docs/verification/full-release')
const mimes = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp',
  '.png':'image/png', '.svg':'image/svg+xml', '.avif':'image/avif', '.woff2':'font/woff2', '.json':'application/json' }
const server = createServer(async (req,res) => {
  const path = new URL(req.url,'http://localhost').pathname
  const file = resolve(dist,path === base ? 'index.html' : path.slice(base.length))
  if (!path.startsWith(base) || !file.startsWith(dist + sep)) { res.writeHead(404).end(); return }
  try {
    const data = await readFile(file)
    res.writeHead(200,{'Content-Type':mimes[extname(file)] ?? 'application/octet-stream'}).end(data)
  }
  catch {
    if (res.headersSent) { res.end(); return }
    res.writeHead(200,{'Content-Type':'text/html'}).end(await readFile(join(dist,'index.html')))
  }
})
await mkdir(out,{recursive:true})
const previewUrl = process.env.NXTU_PREVIEW_URL
if (!previewUrl) await new Promise((done,fail) => server.once('error',fail).listen(0,'127.0.0.1',done))
const root = previewUrl ? new URL(base,previewUrl).href : 'http://127.0.0.1:' + server.address().port + base
const browser = await Browser.launch()
const pause = ms => new Promise(resolve => setTimeout(resolve,ms))
async function run(width,theme,reducedMotion) {
  const mobile = width === 390
  const page = await browser.newPage({width,height:mobile?844:900,mobile,reducedMotion})
  const stamp = `${width}-${theme}-${reducedMotion?'reduced':'normal'}`
  const visible = selector => page.eval(selector => [...document.querySelectorAll(selector)].some(node => node.getClientRects().length),selector)
  const exact = (selector,label) => page.eval(({selector,label}) => [...document.querySelectorAll(selector)].some(node =>
    node.getClientRects().length && node.textContent.trim() === label),{selector,label})
  async function wait(check,label) {
    for (let i=0;i<50;i++) { if (await check()) return; await pause(40) }
    throw Error(label + ' at ' + await page.eval(() => location.pathname))
  }
  const click = (selector,label) => page.eval(({selector,label}) => {
    const node=[...document.querySelectorAll(selector)].find(node => node.getClientRects().length && (!label || node.textContent.trim() === label))
    if (!node) throw Error('Missing ' + (label || selector))
    node.focus({preventScroll:true});node.click()
  },{selector,label})
  const field = (selector,value) => page.eval(({selector,value}) => {
    const node=document.querySelector(selector);if (!node) throw Error('Missing ' + selector)
    const prototype = node.tagName==='TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(prototype,'value').set.call(node,value)
    node.dispatchEvent(new Event('input',{bubbles:true}))
  },{selector,value})
  const role = value => page.eval(value => {
    const node=document.querySelector('.devbar select')
    node.value=value;node.dispatchEvent(new Event('change',{bubbles:true}))
  },value)
  const go = async (path,selector) => {
    await page.goto(root+path,{settleMs:85})
    await wait(() => visible(selector), 'Expected ' + selector)
    await checkLayout()
  }
  const checkLayout = async () => {
    const check = () => page.eval(async () => {
      const transitions=[...document.querySelectorAll('.full-page')].flatMap(node => node.getAnimations())
      await Promise.all(transitions.map(animation => animation.finished.catch(() => {})))
      const faces = [...document.images].filter(image => {
        const collapsed = image.closest('details:not([open])')
        if (collapsed && !collapsed.querySelector(':scope > summary')?.contains(image)) return false
        const box=image.getBoundingClientRect()
        return box.width && box.height && box.bottom>0 && box.top<innerHeight
      })
      await Promise.race([
        Promise.all(faces.map(img => img.decode().catch(() => {}))),
        new Promise(resolve => setTimeout(resolve,700)),
      ])
      const scroller=document.querySelector('.app-scroll')
      return { overflow:document.documentElement.scrollWidth>innerWidth || !!(scroller && scroller.scrollWidth>scroller.clientWidth+1),
        broken:faces.filter(img => img.isConnected && !img.naturalWidth).map(img => ({url:img.currentSrc || img.src, complete:img.complete, loading:img.loading})),
        decorative:[...document.images].some(img => img.alt==='(decorative)') }
    })
    let result = await check()
    for (let attempt=0;attempt<8 && (result.overflow || result.broken.length);attempt++) {
      await pause(75)
      result = await check()
    }
    if (result.overflow) console.error(await page.eval(() => {
      const scroller = document.querySelector('.app-scroll')
      const bounds = scroller?.getBoundingClientRect()
      return {width:innerWidth,documentWidth:document.documentElement.scrollWidth,
        scroller:bounds && [scroller.clientWidth,scroller.scrollWidth,scroller.scrollLeft,scroller.style.paddingRight],
        overflowing:bounds && [...scroller.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right>bounds.right+1)
          .slice(0,12).map(el => [el.tagName,typeof el.className === 'string' ? el.className : '',el.getBoundingClientRect().right])}
    }))
    assert.deepEqual(result,{overflow:false,broken:[],decorative:false})
  }
  const capture = async name => {
    await page.eval(async () => { await document.fonts.ready; await Promise.all([...document.images].filter(img=>img.complete && img.getClientRects().length).map(img=>img.decode().catch(()=>{}))) })
    await checkLayout()
    await page.screenshot({path:join(out,stamp+'-'+name+'.png'),format:'png'})
  }
  try {
    await go('feed','.home-feed')
    await click('.devbar button',theme==='dark'?'Dark':'Light')
    assert.equal(await page.eval(() => document.documentElement.dataset.theme),theme)
    assert.equal(await page.eval(() => document.querySelector('.app-viewport').clientWidth),width)
    assert.deepEqual(await page.eval(() => [...document.querySelectorAll('.desktop-sidebar button')].map(node => node.textContent.trim())),['Feed','Spaces','People','Groups','Achievements','Refer someone'])
    assert.equal(await visible('.desktop-sidebar'),!mobile)
    if (mobile) assert.equal(await page.eval(() => {
      const key = document.querySelector('.floating-compose-key').getBoundingClientRect()
      const feed = document.querySelector('.app-scroll').getBoundingClientRect()
      return key.width === 56 && feed.bottom <= key.top
    }),true)
    const itemKey = 'button[aria-label="Your items"]'
    const keyWidth = await page.eval(selector => document.querySelector(selector).getBoundingClientRect().width,itemKey)
    await click(itemKey)
    assert.equal(await page.eval(selector => document.querySelector(selector).getBoundingClientRect().width,itemKey),keyWidth)
    assert.doesNotMatch(await page.eval(selector => document.querySelector(selector).innerText,itemKey), /\d/)
    await click('.items-panel button','See all your items')
    await wait(() => exact('h1','Your items'),'Your items')
    assert.equal(await exact('.release-tabs button','Items · 13'),true)
    assert.equal(await exact('.release-item strong','XLBL hoodie'),false)
    for (const label of ['Shipped Dec 2','Delivered Mar 2021','Planted Dec 3','Ordered · ships next week']) assert.equal(await exact('.release-item p',label),true)
    assert.equal(await page.eval(() => [...document.querySelectorAll('.release-item[data-store=false] .item-badge')].length),8)
    await capture('items')
    await click('.release-tabs button','History')
    await wait(() => visible('.ledger-line'),'Ledger entries')
    for (const amount of ['+20','−400','+50']) assert.equal(await exact('.ledger-amount strong',amount),true)
    assert.equal(await exact('.ledger-line strong','Reward for a challenge'),true)
    await click('.release-filters button','All items ▾')
    assert.equal(await visible('input[aria-label="Search items"]'),true)
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})

    await go('feed','.home-feed')
    await click('button[aria-label="Calendar"]')
    await wait(() => visible('.month-grid'),'Calendar opened from Feed')
    assert.equal(await page.eval(() => document.querySelectorAll('.month-day-key').length),35)
    if (mobile) assert.equal(await page.eval(() => document.querySelector('.month-grid .calendar-day-dot.has-events').getBoundingClientRect().width),5)
    else assert.equal(await visible('.month-upcoming .event-artwork'),true)
    await click('button[aria-label="Next month"]')
    await wait(() => exact('.month-navigation h2','January 2027'),'Next month')

    await click(mobile ? 'button[aria-label="Open profile drawer"]' : 'button[aria-label="Your menu"]')
    await click('.account-menu button','Orders and private details')
    await wait(() => visible('.orders-page h1'),'Orders opens on top of Calendar')
    assert.equal(await page.eval(() => location.pathname),base+'orders')
    assert.equal(await visible('.month-grid'),false)
    assert.equal(await exact('.orders-page h1','Orders and private details'),true)
    assert.equal(await exact('.private-details h2','Private details'),true)
    assert.equal(await exact('.orders-list strong','XLBL tee'),true)
    await capture('orders')
    await click('.private-details-footer button','Show my details')
    assert.equal(await exact('.orders-page dd','lucia.personal@members.example'),true)
    await click('button[aria-label="Back from orders"]')
    await wait(() => exact('.month-navigation h2','January 2027'),'Orders returns to the selected Calendar month')
    await click('.month-toolbar button','Today')
    await capture('calendar')

    await go('people/demo-lucia','.release-profile')
    await wait(() => page.eval(() => document.querySelector('.story-photo img')?.currentSrc.includes('/full-release/web/persona-lucia-martin')), 'Lucía uses the manifest portrait')
    await click('.story-own button','Orders and private details')
    await wait(() => visible('.orders-page'),'Orders opens from your profile')
    await click('button[aria-label="Back from orders"]')
    await wait(() => visible('.release-profile'),'Orders returns to your profile')
    await click('.story-actions button','Edit profile')
    await wait(() => visible('.profile-editor-sheet'),'Profile editor')
    assert.equal(await page.eval(() => document.querySelectorAll('.story-cover-choices input[type=radio]').length),7)
    assert.equal(await page.eval(mobile => {
      const panel = document.querySelector('.profile-editor-sheet').getBoundingClientRect()
      const shell = document.querySelector('.app-shell').getBoundingClientRect()
      return panel.height <= shell.height && (!mobile || Math.abs(panel.width-shell.width) <= 1)
    },mobile),true)
    await capture('profile-editor')
    await click('.profile-editor-sheet summary')
    await wait(() => visible('.story-cover-choices input'), 'Cover choices open')
    await checkLayout()
    await click('.profile-editor-sheet button[aria-label="Close"]')
    await click('.story-actions button','Edit Story')
    await wait(() => visible('.story-editor-sheet'),'Story editor')
    await capture('story-editor')
    await click('.story-editor-sheet button','Done')

    await go('spaces/vault','.vault-experience')
    await click('.vault-orders')
    await wait(() => visible('.orders-page'),'Orders opens from the Vault')
    await click('button[aria-label="Back from orders"]')
    await wait(() => visible('.vault-experience'),'Orders returns to the Vault')
    await go('items','.release-item-grid')
    await click('button','Your orders ›')
    await wait(() => visible('.orders-page'),'Orders opens from Your items')

    await go('orders','.orders-page')
    await click('.private-details-footer button','Edit personal email')
    await field('.private-details input[name="email"]','preview.test@example.com')
    await click('.private-details button','Save personal email')
    await click('.private-details-footer button','Show my details')
    assert.equal(await exact('.orders-page dd','preview.test@example.com'),true)
    await go('calendar','.month-grid')

    await role('Wizard')
    await wait(() => visible('.month-grid'),'Wizard signed in')
    await go('people/demo-nadia','.release-profile')
    assert.equal(await exact('.profile-private-row dd','Lagos, Nigeria · street hidden'),true)
    assert.equal(await page.eval(() => !!document.querySelector('.story-highlights img[src*="cover-xlbl-hoodie-sunset"]')),true)
    assert.equal(await visible('button[aria-label="Phone, hidden. Show phone"]'),true)
    assert.equal(await page.eval(() => document.querySelector('.release-profile').textContent.includes('+234 000 000 0142')),false)
    await click('button[aria-label="Phone, hidden. Show phone"]')
    assert.equal(await page.eval(() => document.querySelector('.release-profile').textContent.includes('+234 000 000 0142')),true)
    await click('button[aria-label="Hide phone"]')
    await wait(() => page.eval(() => (document.querySelector('.story-cover img')?.naturalWidth ?? 0) > 0), 'Cover image loaded')
    await capture('profile')

    await role('Member')
    await wait(() => visible('.home-feed'),'Member signed in')
    await go('people/demo-nadia','.release-profile')
    if (!mobile) assert.equal(await page.eval(() => {
      const cover = document.querySelector('.story-cover').getBoundingClientRect()
      const rail = document.querySelector('.desktop-sidebar').getBoundingClientRect()
      return cover.width >= innerWidth - 16 && cover.height === 300 && rail.top >= cover.bottom
    }),true)
    await capture('story')
    await go('refer','.referral-bonus')
    await click('.release-list button','Refer')
    const dialog = '[role=dialog]'
    assert.equal(await page.eval(() => [...document.querySelectorAll('[role=dialog] button')].find(node => node.textContent==='Send referral').disabled),true)
    await capture('referral-sheet')
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
    await go('settings','.settings-matrix')
    assert.equal(await page.eval(() => document.querySelectorAll('.settings-matrix tbody tr').length),6)
    await click('button','See your data options')
    await wait(() => visible('.data-rights-sheet'),'Data rights sheet')
    await capture('privacy-sheet')
    await click('.data-rights-sheet button[aria-label="Close"]')

    await role('Newcomer')
    await go('welcome','.ob-arrival')
    assert.equal(await visible('.shell-header-slot'),false)
    assert.equal(await visible('.shell-bottom-slot'),false)
    await click('.ob-arrival button','Step in')
    await wait(() => exact('h1','Before we start'),'Notice step')
    assert.equal(await visible('.release-reward'),false)
    assert.equal(await page.eval(() => document.querySelector('.ob-meter').getAttribute('aria-valuenow')),'0')
    await click('.ob-foot button','Got it')
    await wait(() => visible('.release-reward'),'Onboarding reward')
    await capture('step-reward')
    await pause(640)
    assert.equal(await visible('.release-reward'),true)
    if (reducedMotion) assert.equal(await page.eval(() => getComputedStyle(document.querySelector('.release-reward')).animationName),'release-reward-fade')
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
    assert.equal(await visible('.release-reward'),true)
    await click('.release-reward button','Continue')
    await wait(() => exact('h1','Is this you?'),'Details step')
    await click('.ob-foot button','That’s me')
    await click('.release-reward button','Continue')
    await wait(() => exact('h1','Make your mark'),'Tags step')
    await click('.ob-foot button','Find my House')
    await click('.release-reward button','Continue')
    await wait(() => exact('h1','Find your House'),'House step')
    for (let index=0;index<3;index++) await click('.ob-qo')
    assert.deepEqual(await page.eval(() => [...document.querySelectorAll('.ob-hp b')].map(name => name.textContent)),
      ['Chronos','Forge','Quantum','Tachyon'])
    await checkLayout()
    await click('.ob-foot .ob-join')
    await click('.release-reward button','Continue')
    await wait(() => exact('h1','This is you.'),'Card step')
    await click('.ob-foot button','Share my card')
    await click('.release-reward button','Continue')
    await wait(() => exact('h1','Meet Rafa, your Wizard'),'Wizard step')
    assert.equal(await page.eval(() => document.querySelector('.ob-meter').getAttribute('aria-valuenow')),'5')
    await click('.ob-foot button','I’ll book it later')
    await wait(() => visible('[data-reward=arrival] .reward-content'),'Completed onboarding reward')
    await capture('arrival-reward')
    await click('.release-reward button','Go to NXTU')
    await wait(() => visible('.first-steps'),'First steps in the Feed')

    await role('Recruiter')
    await go('recruiting/candidates','.staff-list-row')
    await click('button','Add a candidate')
    await field(dialog+' input[name=name]','New Candidate')
    await field(dialog+' input[name=email]','new.candidate@testing.example')
    await click(dialog+' button','Add and send the email')
    await wait(() => visible('.staff-list-row') && page.eval(() => document.querySelector('.staff-table')?.innerText.includes('New Candidate')),'Candidate created')
    await page.eval(() => [...document.querySelectorAll('.staff-list-row')].find(row => row.textContent.includes('New Candidate')).click())
    await click('.release-aside a','Open dummy sign-in link')
    await wait(() => exact('h1','Hi New.'),'Candidate sign-in')
    await click('button[aria-label="Get ready"]')
    await wait(() => exact('h1','Get ready'),'Candidate Get ready')
    await click('button[aria-label="X-Team from the inside"]')
    await wait(() => exact('h1','X-Team from the inside'),'Candidate inside')
    await wait(() => page.eval(() => (document.querySelector('.candidate-inside img')?.naturalWidth ?? 0) > 0), 'Shared landing image loaded')
    await capture('candidate')
    assert.equal(await visible('.home-feed'),false)
    await go('feed','.entrance-panel')
    assert.equal(await visible('.home-feed'),false)

    await role('Admin')
    await go('admin/people','.staff-list-row')
    assert.equal(await exact('h1','People and roles'),true)
    assert.equal(await visible('button[aria-label="Your items"]'),false)
    await capture('admin')
    await go('admin/items','.economy-meter')
    assert.equal(await exact('.release-tabs button','Live · 13'),true)
    assert.equal(await exact('.release-tabs button','Ended · 3'),true)
    assert.equal(await exact('.admin-items-table td','212 owned'),true)
    await checkLayout()
    await go('admin/spaces','.admin-workspace')
    assert.equal(await exact('.admin-workspace button','Ask for changes'),true)
    await checkLayout()
    await go('admin/onboarding','.staff-nav')
    await go('admin/clients','.staff-list-row')
    await go('admin/reports','.staff-nav')
    await role('Member')
    await go('achievements','.achievement-pins')
    await capture('achievements')
    assert.equal(await exact('.release-heading span',mobile ? '9 of 24' : '24 in all · you have 9'),true)
    await click('[data-anniversary=true] li:nth-child(5) button')
    await wait(() => visible('.pin-detail-sheet'),'Pin detail')
    await capture('pin-sheet')
    await click('.pin-detail-sheet button[aria-label="Close"]')
    await role('Vault team')
    await go('spaces','.hub-view')
    await checkLayout()
    await go('people/demo-lucia','.profile-private')
    assert.equal(await exact('.profile-private h2','Fulfilment details'),true)
    await checkLayout()
    await role('Candidate')
    await go('candidate','.candidate-shell')
    await checkLayout()
    await go('candidate/ready','.candidate-shell')
    await checkLayout()
    await go('candidate/inside','.candidate-inside')
    await checkLayout()
    await role('Member')
    await page.eval(() => localStorage.removeItem('nxtu-demo-anniversary'))
    await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'Date.now = () => Date.UTC(2026,2,15,12)'})
    await go('feed','[data-reward=anniversary] .release-reward')
    await capture('anniversary-reward')
    await click('.reward-actions button','Just keep it')
    await wait(async () => !await visible('.release-reward'),'Anniversary stays dismissed')
    await role('Public Visitor')
    await wait(() => visible('#signin'),'Public Visitor entrance')
    await checkLayout()
    assert.deepEqual(page.consoleErrors.filter(error => !/404|net::ERR/.test(error)),[])
    console.log('Passed ' + stamp)
  } finally { await page.close() }
}
try {
  const results = []
  for (const width of [390,1440]) for (const theme of ['dark','light']) {
    if (process.env.NXTU_CASE && process.env.NXTU_CASE !== `${width}-${theme}`) continue
    try { await run(width,theme,theme==='light') }
    catch (error) { results.push(error);console.error(width,theme,error) }
  }
  assert.equal(results.length,0)
} finally {
  await browser.close()
  if (server.listening) server.close()
}
