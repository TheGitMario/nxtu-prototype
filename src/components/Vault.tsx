import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { DemoData } from '../mock/mockData'
import type { Person, Post, ShippingDetails } from '../types'
import type { SocialState, SocialWorld } from '../services/socialState'
import { ordersFor, shippingFor } from '../services/socialState'
import { addToBag, allSizesFor, bagKey, CATEGORIES, defaultPick, findStyle, guideFor, isPreorder, lineInfo, lineProblem, MAX_QTY, missingChoice, newestFirst, orderPriceLine, orderStatusLabel, starterNote, photosFor, reviewableOrder, reviewRewardOf, qtyOf, removeFromBag, restoreLine, setLineQty, shelf, sizesFor, starterFor, vaultOf, STOREFRONTS, type Storefront, type VaultLine, type VaultProduct, type VaultState, type VaultFeature, featureTarget, liveFeatures, saveFeature, removeFeature } from '../services/vault'
import { Chips, coins, Dropdown, Gallery, lowestPrice, Price, ReviewForm, Reviews, Shortfall, type ReviewInput, SizeGuideSheet, StarterProgress, Tile, VaultCarousel, VaultHero, VaultImg } from './VaultParts'
import VaultManage from './VaultManage'
import BannerLike from './BannerLike'
import Sheet from './Sheet'
import ShippingForm from './ShippingForm'
import Toast from './Toast'
import ReleaseImage from './ReleaseImage'
import { productImages } from '../services/releaseItems'
import { BoxIcon, DotsIcon, GiftIcon, SettingsIcon } from './icons'
import VaultBannerEditor from './VaultBannerEditor'
import { DEMO_NOW } from '../services/feedLogic'
import { regionName, shippingCountryName } from '../services/shippingCountries'
import { shippingLines } from '../services/shippingDetails'

type View = 'home' | 'browse' | 'product' | 'cart' | 'checkout' | 'done' | 'starter' | 'orders' | 'order' | 'manage'
type Origin = 'home' | 'browse' | 'starter'
type Pick = { productId: string; style: string; fit: string; color: string; size: string; giftUid: string }
export interface VaultProps {
  data: DemoData; world: SocialWorld; state: SocialState; viewer: Person; held: number; canManage: boolean
  onVault(change: (vault: VaultState) => VaultState): void
  onCheckout(storefront: Storefront, requestId: string): { ok: true; orderIds: string[]; preorderOnly: boolean } | { ok: false; message: string }
  onSave(details: ShippingDetails): string | null
  onLedger(opener: HTMLElement): void; onOrders(opener: HTMLElement): void; onPost(postId: string, opener: HTMLElement): void
  onOrderStatus(orderId: string, status: string, tracking: string): string | null
  onCloseStarter(productId: string, outcome: 'made' | 'cancelled'): { ok: true; message: string } | { ok: false; message: string }
  onReview(productId: string, input: ReviewInput): { ok: true; reward: number } | { ok: false; message: string }
}

const toTop = () => document.querySelector('.app-scroll')?.scrollTo({ top: 0 })
const SORTS = { featured: 'Featured', newest: 'Newest', low: 'Price low to high', high: 'Price high to low', name: 'Name' } as const
const ORIGIN_LABEL: Record<Origin, string> = { home: 'Shop', browse: 'Shop', starter: 'X-Starter' }
const isBrazil = (country?: string) => !!country && /^(BR|Brazil|Brasil)$/i.test(country.trim())
/** One line for a saved address: name, city and state, country. */
const shortAddress = (saved: ShippingDetails) => [saved.name, [saved.city, regionName(saved.country, saved.region)].filter(Boolean).join(', '), shippingCountryName(saved.country)].filter(Boolean).join(' · ')
const placedDay = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: new Date(at).getUTCFullYear() === new Date().getUTCFullYear() ? undefined : 'numeric', timeZone: 'UTC' })

/** The Vault as a Space: Creative Services' storefront ideas in NXTU's look, plus Manage for admins and the Vault team. */
export default function Vault(props: VaultProps) {
  const { data, world, state, viewer, held, canManage, onVault } = props
  const vault = vaultOf(state)
  const saved = shippingFor(state, viewer, viewer.uid)
  const [storefront, setStorefront] = useState<Storefront>(isBrazil(saved?.country) ? 'Brazil' : 'Global')
  const [view, setView] = useState<View>('home')
  const [origin, setOrigin] = useState<Origin>('browse')
  const [filters, setFilters] = useState({ query: '', category: 'All', collection: 'All', sort: 'newest' as keyof typeof SORTS })
  const [pick, setPick] = useState<Pick>({ productId: '', style: '', fit: '', color: '', size: '', giftUid: '' })
  const [giftOn, setGiftOn] = useState(false)
  const [quick, setQuick] = useState<HTMLElement | null>(null)
  const [guide, setGuide] = useState<HTMLElement | null>(null)
  const [unit, setUnit] = useState<'in' | 'cm' | null>(null)
  const [shipping, setShipping] = useState<HTMLElement | null>(null)
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [lineError, setLineError] = useState<Record<number, string>>({})
  const [bannerEdit, setBannerEdit] = useState<{ create: boolean; draft: VaultFeature } | null>(null)
  const [editPhone, setEditPhone] = useState(true), [bannerMenuOpen, setBannerMenuOpen] = useState(false), [activeBanner, setActiveBanner] = useState(0), [manageTab, setManageTab] = useState<'Orders' | 'Banners'>('Orders')
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => { setSlot(document.getElementById('space-bar-slot')) }, [])
  // On phones the banner fills the screen under the NXTU and Vault bars, down to the bottom bar (Jorge's ask). Measured, because the bars change height.
  useLayoutEffect(() => {
    if (view !== 'home') return
    const scroller = document.querySelector<HTMLElement>('.app-scroll')
    const fit = () => {
      const carousel = document.querySelector<HTMLElement>('.vault-space .vault-carousel'); if (!carousel || !scroller) return
      const nav = [...document.querySelectorAll<HTMLElement>('.mobile-bottom-nav')].find(el => el.getClientRects().length)
      const bottom = nav ? nav.getBoundingClientRect().top : scroller.getBoundingClientRect().bottom
      const top = carousel.getBoundingClientRect().top + scroller.scrollTop
      carousel.style.setProperty('--vault-hero-h', `${Math.max(420, Math.round(bottom - top - 12))}px`)
    }
    fit()
    const observer = new ResizeObserver(fit); if (scroller) observer.observe(scroller)
    return () => observer.disconnect()
  }, [view, storefront])
  const [toast, setToast] = useState<{ id: number; text: string; action?: { label: string; onClick(): void } } | null>(null)
  const [orderId, setOrderId] = useState(''), [reviewOpen, setReviewOpen] = useState(false)
  const [placed, setPlaced] = useState<{ ids: string[]; preorderOnly: boolean } | null>(null)
  const request = useRef(''), busy = useRef(false)
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), 4000); return () => clearTimeout(timer) }, [toast])
  const store = vault.stores[storefront]
  const items = shelf(vault, storefront)
  const orders = useMemo(() => [...(world.orders ?? []), ...state.orders], [world.orders, state.orders])
  const bag = vault.bags[bagKey(viewer.uid, storefront)] ?? []
  const lines = bag.map((line, index) => ({ line, index, info: lineInfo(vault, line) })).filter(row => row.info)
  const total = lines.reduce((sum, row) => sum + row.info!.total, 0)
  const count = bag.reduce((sum, line) => sum + qtyOf(line), 0)
  const challenges = useMemo(() => [...state.posts, ...data.posts].filter((post): post is Post => post.type === 'challenge' && post.reward?.itemTypeId === 'xcoin' && !post.lock), [state.posts, data.posts])
  const people = data.people.filter(person => person.uid !== viewer.uid && person.uid !== 'demo-vault' && !person.roles?.includes('candidate'))
  const product = vault.products.find(row => row.id === pick.productId)
  const style = findStyle(product, pick.style)
  const shownUnit = unit ?? store.unit
  const say = (text: string, action?: { label: string; onClick(): void }) => setToast({ id: Date.now(), text, action })

  const go = (to: View) => { const next: View = to === 'browse' ? 'home' : to; setView(next); setError(''); setNotice(''); setLineError({}); setReviewOpen(false); toTop(); if (next === 'checkout') { request.current = crypto.randomUUID(); busy.current = false } }
  const choose = (next: VaultProduct, target: 'product' | 'quick', opener?: HTMLElement) => {
    const first = next.styles.find(s => filters.category !== 'All' && s.category === filters.category) ?? next.styles[0]
    setPick({ productId: next.id, style: first.name, ...defaultPick(first), giftUid: '' }); setGiftOn(false); setError('')
    if (view === 'home' || view === 'browse' || view === 'starter') setOrigin(view)
    if (target === 'quick' && opener) setQuick(opener); else { setQuick(null); go('product') }
  }
  const browse = (patch: Partial<typeof filters>) => { setFilters({ query: '', category: 'All', collection: 'All', sort: 'newest', ...patch }); go('home'); requestAnimationFrame(() => { const el = document.getElementById('vault-shop'); const sc = document.querySelector('.app-scroll'); if (el && sc) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 12 }) }
  const switchStore = (next: Storefront) => {
    if (next === storefront) return
    setStorefront(next); setUnit(null); setFilters(f => ({ ...f, query: '', category: 'All', collection: 'All' }))
    if (view === 'product' || view === 'checkout' || view === 'done') go(view === 'product' ? (origin === 'browse' ? 'home' : origin) : 'cart')
  }
  const add = () => {
    if (!product || !style) return
    const line: VaultLine = { productId: product.id, style: style.name, fit: pick.fit || undefined, color: pick.color || undefined, size: pick.size || undefined, giftUid: giftOn && pick.giftUid ? pick.giftUid : undefined }
    if (giftOn && !pick.giftUid) { setError('Pick who gets it.'); return }
    let problem = ''
    onVault(current => { const result = addToBag(current, viewer.uid, storefront, line); problem = result.error; return result.vault })
    if (problem) { setError(problem); return }
    setError(''); say('In your cart', { label: 'View cart', onClick: () => { setToast(null); setQuick(null); go('cart') } })
  }
  const remove = (index: number, line: VaultLine, label: string) => {
    onVault(current => removeFromBag(current, viewer.uid, storefront, index))
    say(`${label} removed`, { label: 'Undo', onClick: () => { setToast(null); onVault(current => restoreLine(current, viewer.uid, storefront, index, line)) } })
  }
  const step = (index: number, qty: number) => {
    let problem = ''
    onVault(current => { const result = setLineQty(current, viewer.uid, storefront, index, qty); problem = result.error; return result.vault })
    setLineError(e => ({ ...e, [index]: problem }))
  }
  const place = () => {
    if (busy.current) return
    busy.current = true
    const result = props.onCheckout(storefront, request.current)
    if (!result.ok) { busy.current = false; setError(result.message); return }
    setPlaced({ ids: result.orderIds, preorderOnly: result.preorderOnly }); go('done')
  }
  /** Moves what Brazil sells into the Brazil cart and switches to it. Anything Brazil doesn't sell stays in the Global cart. */
  const moveToBrazil = () => {
    let moved = 0, kept = 0
    onVault(current => {
      let next = current
      const global = current.bags[bagKey(viewer.uid, 'Global')] ?? []
      const stay: VaultLine[] = []
      for (const line of global) {
        if (lineProblem(next, 'Brazil', { ...line, qty: 1 })) { stay.push(line); kept += qtyOf(line); continue }
        const result = addToBag(next, viewer.uid, 'Brazil', { ...line, qty: undefined })
        if (result.error) { stay.push(line); kept += qtyOf(line); continue }
        next = result.vault
        for (let i = 1; i < qtyOf(line); i++) next = addToBag(next, viewer.uid, 'Brazil', { ...line, qty: undefined }).vault
        moved += qtyOf(line)
      }
      return { ...next, bags: { ...next.bags, [bagKey(viewer.uid, 'Global')]: stay } }
    })
    setStorefront('Brazil'); setUnit(null); go('cart')
    setNotice(kept ? `Moved ${moved} to your Brazil cart. ${kept} ${kept === 1 ? 'isn’t' : 'aren’t'} sold in Brazil and stayed in Global.` : `Moved ${moved} to your Brazil cart.`)
  }

  const tile = (row: VaultProduct) => <Tile key={row.id} product={row} vault={vault} orders={orders} onOpen={() => choose(row, 'product')} onQuick={opener => choose(row, 'quick', opener)} />
  const heroButton = (feature: VaultFeature) => featureTarget(feature) === 'starter' ? go('starter') : browse({ collection: feature.collection })
  const starterCard = (large = false) => <section className={`vault-starter-card ${large ? 'large' : ''}`}>
    <VaultImg src="xstarter-hero" className="vault-starter-image" />
    <div><p className="vault-eyebrow">X-Starter · Pre-order</p><h2>Help new gear get made</h2><p>Pre-order with X-Coins. If the goal isn’t reached, everyone gets their X-Coins back.</p>
      {!large && <button type="button" className="vault-orders" onClick={() => go('starter')}>See pre-orders</button>}</div>
  </section>

  const closed = !store.open && <div className="vault-closed" role="status"><strong>The {storefront} storefront is closed right now.</strong><p>{store.closedNote || 'You can look around. Checkout opens again soon.'}</p></div>

  const categoryOptions = CATEGORIES.map(c => ({ value: c as string, label: c as string, count: items.filter(p => p.styles.some(s => s.category === c)).length })).filter(o => o.count > 0)
  const live = items.find(p => isPreorder(vault, p.id))
  const strip = live && (() => { const c = vault.starter[live.id], n = orders.filter(o => o.preorderOf === live.id).reduce((t, o) => t + qtyOf(o), 0) + c.startCount
    return <button type="button" className="vault-starter-strip" onClick={() => go('starter')}><VaultImg src={live.styles[0].photos[0].src} />
      <span className="vault-strip-copy"><span className="vault-strip-tag">X-Starter · {n} of {c.goal} pre-orders in</span><strong>{live.name}</strong><span className="vault-strip-bar"><i style={{ width: `${Math.min(100, n / c.goal * 100)}%` }} /></span></span>
      <span className="vault-strip-go">See pre-orders ›</span></button> })()
  const collections = ['XLBL', 'Legacy Lab', 'Sale'].filter(c => items.some(p => c === 'Sale' ? p.styles.some(s => s.was) : p.collection === c))
  const visible = items.filter(p => (filters.collection === 'All' || (filters.collection === 'Sale' ? p.styles.some(s => s.was) : p.collection === filters.collection))
    && (filters.category === 'All' || p.styles.some(s => s.category === filters.category))
    && [p.name, p.collection, p.description, ...p.styles.flatMap(s => [s.name, s.category])].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase()))
  if (filters.sort !== 'featured') visible.sort((a, b) => filters.sort === 'newest' ? b.addedAt.localeCompare(a.addedAt) : filters.sort === 'name' ? a.name.localeCompare(b.name) : filters.sort === 'low' ? lowestPrice(a) - lowestPrice(b) : lowestPrice(b) - lowestPrice(a))
  const stored = canManage ? vault.featured[storefront] : liveFeatures(vault.featured[storefront], DEMO_NOW)
  const banners = !bannerEdit ? stored : bannerEdit.create ? [...stored, bannerEdit.draft] : stored.map(row => row.id === bannerEdit.draft.id ? bannerEdit.draft : row)
  const current = banners[Math.min(activeBanner, banners.length - 1)]
  const bannerMenu = canManage && <div className="vault-banner-admin">
    <button type="button" aria-label="Edit banner" aria-expanded={bannerMenuOpen} onClick={() => setBannerMenuOpen(v => !v)} className="grid size-11 place-items-center bg-[#171719] text-white"><DotsIcon vertical /></button>
    {bannerMenuOpen && <div role="menu" className="vault-banner-menu">
      {current && <button role="menuitem" type="button" onClick={() => { setBannerMenuOpen(false); setBannerEdit({ create: false, draft: { ...current } }) }}>Edit this banner</button>}
      {stored.length < 3 && <button role="menuitem" type="button" onClick={() => { setBannerMenuOpen(false); setBannerEdit({ create: true, draft: { id: `f-${Date.now().toString(36)}`, collection: '', eyebrow: 'New in', title: 'New banner', line: '', image: 'xstarter-hero', target: 'starter', buttonText: 'See pre-orders', buttonColor: 'white' } }) }}>Add a banner</button>}
      <button role="menuitem" type="button" onClick={() => { setBannerMenuOpen(false); setManageTab('Banners'); go('manage') }}>Manage banners</button>
      <p className="text-xs text-muted">{stored.length} of 3 in {storefront} · they take turns every 5 seconds</p>
    </div>}
  </div>
  const homeView = <>
    {bannerEdit && editPhone && <p className="vault-phone-stage-note">Phone view while you edit the Mobile crop. Switch the preview to Desktop to see the wide banner.</p>}
    <div className={bannerEdit && editPhone ? 'vault-phone-stage' : ''}><VaultCarousel key={storefront} editing={!!bannerEdit} showId={bannerEdit?.draft.id} onActive={setActiveBanner}
      slides={banners.map((feature, i) => ({ id: feature.id, title: feature.title, node: <VaultHero feature={feature} heading={i === 0} onButton={() => heroButton(feature)} /> }))}
      extra={<><BannerLike id="space:vault" title="The Vault" />{bannerMenu}</>} /></div>
    {bannerEdit && <section className="inline-banner-editor vault-inline-banner" aria-label={bannerEdit.create ? 'Add banner' : 'Edit banner'}><h2>{bannerEdit.create ? 'Add banner' : 'Edit banner'}</h2>
      <VaultBannerEditor key={bannerEdit.draft.id} vault={vault} start={bannerEdit.draft} create={bannerEdit.create} storefront={storefront}
        onChange={draft => setBannerEdit(edit => edit && { ...edit, draft })} onPreviewSize={setEditPhone}
        onCancel={() => setBannerEdit(null)}
        onRemove={() => { const id = bannerEdit.draft.id; onVault(v => removeFeature(v, storefront, id)); setBannerEdit(null); say('Banner removed') }}
        onSave={feature => { let problem = ''; onVault(v => { const r = saveFeature(v, storefront, feature); problem = r.error; return r.vault }); if (!problem) { setBannerEdit(null); say(bannerEdit.create ? 'Banner added' : 'Banner saved') } return problem }} /></section>}
    {closed}
    {strip}
    <section id="vault-shop" className="vault-shop">
    <div className="vault-filter-top"><form className="vault-search" role="search" onSubmit={e => e.preventDefault()}><input type="search" aria-label="Search the Vault" placeholder="Search the Vault" value={filters.query} onChange={e => setFilters({ ...filters, query: e.target.value })} /></form>
      <Dropdown label="Category" value={filters.category} options={[{ value: 'All', label: 'All gear', count: items.length }, ...categoryOptions]} onPick={category => setFilters({ ...filters, category })} /></div>
    {collections.length > 0 && <div className="vault-filter-row"><Chips label="Collections" values={['All', ...collections]} value={filters.collection} onPick={collection => setFilters({ ...filters, collection })} /></div>}
    <div className="vault-items-heading"><h2 className="vault-count">{visible.length} {visible.length === 1 ? 'item' : 'items'}</h2>
      <label className="vault-sort"><span>{SORTS[filters.sort]}</span><select aria-label="Sort items" value={filters.sort} onChange={e => setFilters({ ...filters, sort: e.target.value as keyof typeof SORTS })}>{Object.entries(SORTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><span aria-hidden="true">▾</span></label></div>
    {visible.length ? <div className="vault-grid">{visible.map(tile)}</div>
      : <div className="vault-empty"><p>Nothing matches. Try another word or clear the filters.</p><button type="button" className="vault-btn secondary" onClick={() => browse({})}>Clear filters</button></div>}
    </section>
  </>

  const detail = (inQuick: boolean) => {
    if (!product || !style) return <div className="vault-empty"><p>That item isn’t here anymore.</p><button type="button" className="vault-btn secondary" onClick={() => go('browse')}>Browse the Vault</button></div>
    const campaign = starterFor(vault, product.id), preorder = isPreorder(vault, product.id)
    const fit = style.fits?.find(f => f.name === pick.fit)
    const colours = style.fits ? [...new Map(style.fits.flatMap(f => f.colors).map(c => [c.name, c])).values()] : []
    const sizes = allSizesFor(style, pick.fit), available = sizesFor(style, pick.fit, pick.color)
    const missing = missingChoice(style, pick), g = guideFor(style, pick.fit)
    const soldOut = style.stock === 0 || campaign?.status === 'cancelled'
    const blocked = !store.open || soldOut
    const label = !store.open ? 'Storefront closed' : soldOut ? 'Sold out' : missing || (preorder ? 'Pre-order' : 'Add to cart')
    const pickFit = (name: string) => {
      const next = style.fits?.find(f => f.name === name)
      const color = next?.colors.some(c => c.name === pick.color) ? pick.color : next?.colors[0]?.name ?? ''
      const ok = sizesFor(style, name, color)
      setPick({ ...pick, fit: name, color, size: ok.includes(pick.size) ? pick.size : ok.length === 1 ? ok[0] : '' }); setError('')
    }
    const pickColor = (name: string) => { const ok = sizesFor(style, pick.fit, name); setPick({ ...pick, color: name, size: ok.includes(pick.size) ? pick.size : '' }); setError('') }
    const button = <button type="button" className="vault-btn primary wide" disabled={!!missing || blocked} onClick={add}>{label}</button>
    return <div className={`vault-pdp ${inQuick ? 'quick' : ''}`}>
      <div className="vault-pdp-media"><Gallery photos={photosFor(style, pick.fit, pick.color)} name={product.name} /></div>
      <div className="vault-pdp-info">
        {!inQuick && <h1 className="vault-pdp-title">{product.name}</h1>}
        <Price amount={style.price} was={style.was} size={18} />
        {campaign && <><span className="vault-badge starter inline">X-Starter · Pre-order</span><p className="text-sm">{campaign.pitch}</p><StarterProgress vault={vault} orders={orders} productId={product.id} /></>}
        {product.description && <p className="vault-description">{product.description}</p>}
        {product.styles.length > 1 && <div className="vault-choice"><h2>Style</h2><Chips label="Style" values={product.styles.map(s => s.name)} value={pick.style} onPick={name => { const next = findStyle(product, name); setPick({ ...pick, style: name, ...defaultPick(next) }); setError('') }}
          render={new Set(product.styles.map(s => s.price)).size > 1 ? name => <>{name}<span className="vault-chip-price">{coins(findStyle(product, name)?.price ?? 0)}</span></> : undefined} /></div>}
        {style.fits && <div className="vault-choice"><h2>Fit</h2><Chips label="Fit" values={style.fits.map(f => f.name)} value={pick.fit} onPick={pickFit} /></div>}
        {style.fits && <div className="vault-choice"><h2>Colour<span className="vault-choice-value"> · {pick.color}</span></h2><Chips label="Colour" values={colours.map(c => c.name)} value={pick.color} onPick={pickColor}
          disabled={name => !fit?.colors.some(c => c.name === name)}
          render={name => <><span className="vault-swatch" style={{ background: colours.find(c => c.name === name)?.swatch }} aria-hidden="true" />{name}</>} /></div>}
        {sizes.length > 0 && <div className="vault-choice"><div className="vault-choice-head"><h2>Size</h2>{g && <button type="button" className="vault-link" onClick={e => setGuide(e.currentTarget)}>Size guide</button>}</div>
          {g && <p className="text-xs text-muted">{g.guide.fit}</p>}
          <Chips label="Size" values={sizes} value={pick.size} onPick={size => { setPick({ ...pick, size }); setError('') }} disabled={size => !available.includes(size) || style.offSizes.includes(size)} /></div>}
        {!inQuick && !preorder && <div className="vault-gift"><label><input type="checkbox" checked={giftOn} onChange={e => setGiftOn(e.target.checked)} /> <GiftIcon size={16} /> Send it to an X-Teamer</label>
          {giftOn && <label className="space-field mt-2">Who gets it<select value={pick.giftUid} onChange={e => setPick({ ...pick, giftUid: e.target.value })}><option value="">Pick someone</option>{people.map(person => <option key={person.uid} value={person.uid}>{person.displayName}</option>)}</select></label>}
          {giftOn && pick.giftUid && <p className="text-xs text-muted mt-2">They get an Inbox note to add their address. You don’t see it.</p>}</div>}
        <Shortfall need={style.price + total - held} challenges={challenges} onPost={props.onPost} canLower={count > 0} />
        {error && <p role="alert" className="vault-error">{error}</p>}
        <div className="vault-actions vault-pdp-actions">{button}
          {inQuick && <button type="button" className="vault-btn secondary" onClick={() => { setQuick(null); go('product') }}>See full details</button>}</div>
        {preorder && !inQuick && <p className="vault-terms">You pay now. If the goal is reached, it ships when it’s made. If not, your X-Coins come back.</p>}
      </div>
      {!inQuick && <div className="vault-pdp-below"><Reviews guideKey={g?.key} productId={product.id} people={data.people} sizes={!!g}
          mine={(vault.reviews ?? []).filter(review => review.key === (g?.key ?? product.id))}
          write={reviewBox(product, sizes, !!g)} />
        {(() => { const related = items.filter(p => p.id !== product.id && (product.collection ? p.collection === product.collection : p.styles[0].category === style.category)).slice(0, 3)
          return related.length ? <section className="vault-section"><h2 className="vault-h2">{product.collection ? `More ${product.collection}` : 'More like this'}</h2><div className="vault-grid">{related.map(tile)}</div></section> : null })()}</div>}
      {!inQuick && <div className="vault-buybar"><Price amount={style.price} was={style.was} size={16} />{button}</div>}
    </div>
  }

  const after = held - total
  const cartView = !lines.length ? <div className="vault-empty"><p>Your {storefront} cart is empty.</p><button type="button" className="vault-btn primary" onClick={() => browse({})}>Browse the Vault</button></div> : <>
    <ul className="vault-lines">{lines.map(({ line, index, info }) => <li key={index}><VaultImg src={info!.photo} className="vault-line-art" />
      <div className="min-w-0"><strong>{info!.label}</strong>{info!.detail && <span>{info!.detail}</span>}{info!.preorder && <span className="vault-badge starter inline">X-Starter pre-order</span>}{line.giftUid && <span className="vault-gift-line"><GiftIcon size={13} /> Gift for {data.people.find(person => person.uid === line.giftUid)?.displayName}</span>}
        <div className="vault-stepper" role="group" aria-label={`Quantity of ${info!.label}`}><button type="button" aria-label="One less" disabled={info!.qty <= 1} onClick={() => step(index, info!.qty - 1)}>−</button><span aria-live="polite">{info!.qty}</span><button type="button" aria-label="One more" disabled={info!.qty >= MAX_QTY} onClick={() => step(index, info!.qty + 1)}>+</button></div>
        {lineError[index] && <span className="vault-error" role="alert">{lineError[index]}</span>}</div>
      <div className="vault-line-end"><Price amount={info!.total} /><button type="button" className="vault-link danger" onClick={() => remove(index, line, info!.label)}>Remove</button></div></li>)}</ul>
    <dl className="vault-total"><div><dt>Total</dt><dd><Price amount={total} size={16} /></dd></div><div><dt>You have</dt><dd>{coins(held)}</dd></div>{after >= 0 && <div><dt>Left after</dt><dd>{coins(after)}</dd></div>}</dl>
    {closed}
    <Shortfall need={-after} challenges={challenges} onPost={props.onPost} canLower={count > 1} />
    <div className="vault-actions stack">{after >= 0 && store.open && <button type="button" className="vault-btn primary wide" onClick={() => go('checkout')}>Continue to checkout</button>}<button type="button" className="vault-btn secondary" onClick={() => go('browse')}>Keep shopping</button></div>
  </>

  const needsAddress = lines.some(row => !row.line.giftUid)
  const preorders = lines.filter(row => row.info!.preorder)
  const brazilAddress = storefront === 'Global' && needsAddress && isBrazil(saved?.country)
  const checkoutView = !lines.length || after < 0 ? cartView : <>
    <ul className="vault-lines vault-checkout-lines" aria-label="What you’re getting">{lines.map(({ line, index, info }) => <li key={index}><VaultImg src={info!.photo} className="vault-line-art" />
      <div className="min-w-0"><strong>{info!.label}</strong><span>{[info!.detail, `Qty ${info!.qty}`].filter(Boolean).join(' · ')}</span>{info!.preorder && <span className="vault-badge starter inline">X-Starter pre-order</span>}{line.giftUid && <span className="vault-gift-line"><GiftIcon size={13} /> Gift for {data.people.find(person => person.uid === line.giftUid)?.displayName}</span>}</div>
      <div className="vault-line-end"><Price amount={info!.total} /></div></li>)}</ul>
    <dl className="vault-total"><div><dt>{storefront} order</dt><dd><Price amount={total} size={16} /></dd></div><div><dt>Left after</dt><dd>{coins(after)}</dd></div></dl>
    {brazilAddress && <div className="vault-note brazil"><strong>Your address is in Brazil</strong><p>This is the Global cart. The Brazil storefront makes and ships gear inside Brazil.</p><button type="button" className="vault-btn secondary" onClick={moveToBrazil}>Switch to Brazil</button></div>}
    {preorders.length > 0 && <div className="vault-note"><strong>Includes {preorders.length === 1 ? 'an X-Starter pre-order' : `${preorders.length} X-Starter pre-orders`}</strong><p>It counts toward the goal. If the goal isn’t reached, your X-Coins come back.</p></div>}
    {needsAddress && <div className="vault-note"><strong>Shipping</strong>{saved ? <p>{shortAddress(saved)}</p> : <p>Add where to ship your first Vault order. Only you and the Vault team see it.</p>}
      <button type="button" className="vault-btn secondary" onClick={e => setShipping(e.currentTarget)}>{saved ? 'Change address' : 'Add shipping details'}</button></div>}
    {lines.some(row => row.line.giftUid) && <div className="vault-note"><strong>Gifts</strong><p>We ask each person for their address in their Inbox.</p></div>}
    {error && <p role="alert" className="vault-error">{error}</p>}
    <div className="vault-actions stack"><button type="button" className="vault-btn primary wide" disabled={needsAddress && !saved} onClick={place}>{needsAddress && !saved ? 'Add shipping details first' : `${preorders.length === lines.length ? 'Pre-order' : 'Get it'} · ${coins(total)} X-Coins`}</button>
      <button type="button" className="vault-btn secondary" onClick={() => go('cart')}>Back to cart</button></div>
  </>

  const done = placed ? state.orders.filter(order => placed.ids.includes(order.id)) : []
  const doneView = <div className="vault-done"><p className="vault-eyebrow">{placed?.preorderOnly ? 'Pre-order in' : 'Order placed'}</p><h1>{placed?.preorderOnly ? 'You’re in.' : 'It’s yours.'}</h1>
    <p>{placed?.preorderOnly ? 'Your pre-order counts toward the goal. We’ll tell you in your Inbox when it’s made.' : `The Vault team packs it next. You’ll see each step in Your orders.${done.some(o => o.preorderOf) ? ' Pre-orders ship once their goal is reached.' : ''}`}</p>
    <ul className="vault-lines">{done.map(order => <li key={order.id}>{order.art && <VaultImg src={order.art} className="vault-line-art" />}<div className="min-w-0"><strong>{order.itemLabel}</strong>{(order.detail || order.preorderOf) && <span>{[order.detail, starterNote(order)].filter(Boolean).join(' · ')}</span>}{order.giftUid && <span className="vault-gift-line"><GiftIcon size={13} /> Gift for {data.people.find(p => p.uid === order.giftUid)?.displayName}</span>}</div><div className="vault-line-end"><Price amount={order.price} /></div></li>)}</ul>
    <div className="vault-actions"><button type="button" className="vault-btn primary" onClick={() => go('orders')}>See your orders</button><button type="button" className="vault-btn secondary" onClick={() => go('home')}>Back to the Vault</button></div></div>

  const mine = newestFirst(ordersFor(world, state, viewer, viewer.uid).filter(order => order.spaceId === 'vault').map(order => ({ ...order, status: vault.orderStatus[order.id]?.status ?? order.status, code: vault.orderStatus[order.id]?.tracking })))
  const art = (order: (typeof mine)[number]) => order.art ? <VaultImg src={order.art} className="vault-line-art" /> : productImages[order.itemLabel] ? <ReleaseImage {...productImages[order.itemLabel]} alt="" className="vault-line-art release" /> : <span className="vault-line-art placeholder" aria-hidden="true" />
  const statusChip = (order: (typeof mine)[number]) => <span className={`vault-status s-${order.status}`}>{order.statusLabel && order.status === 'placed' ? order.statusLabel : orderStatusLabel(order.status)}</span>
  const openOrder = (id: string) => { setOrderId(id); go('order') }
  const ordersView = <>
    <h1 className="vault-page-title">Your orders</h1>
    {mine.length ? <ul className="vault-lines vault-order-list">{mine.map(order => <li key={order.id}>
      <button type="button" className="vault-order-row" onClick={() => openOrder(order.id)} aria-label={`${order.itemLabel}, ${orderStatusLabel(order.status)}. Open the order.`}>
        {art(order)}
        <span className="min-w-0 vault-order-copy"><strong>{order.itemLabel}</strong>
          <span>{[order.detail, starterNote(order), order.giftUid ? `Gift for ${data.people.find(p => p.uid === order.giftUid)?.displayName}` : '', orderPriceLine(order), placedDay(order.placedAt)].filter(Boolean).join(' · ')}</span></span>
        <span className="vault-line-end">{statusChip(order)}<span className="vault-row-go" aria-hidden="true">›</span></span></button></li>)}</ul>
      : <div className="vault-empty"><p>No Vault orders yet.</p><button type="button" className="vault-btn primary" onClick={() => browse({})}>Browse the Vault</button></div>}
    <div className="vault-note"><strong>Shipping address</strong>{saved ? <p>{shortAddress(saved)}</p> : <p>Not saved yet. You add it at your first checkout.</p>}
      <button type="button" className="vault-btn secondary" onClick={e => setShipping(e.currentTarget)}>{saved ? 'Change address' : 'Add address'}</button></div>
  </>

  const reward = reviewRewardOf(vault)
  /** Opens the item's page at its reviews with the form open. */
  const reviewFromOrder = (productId: string) => {
    const next = vault.products.find(row => row.id === productId); if (!next) return
    choose(next, 'product'); setReviewOpen(true)
    requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.getElementById('vault-reviews'); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }) }))
  }
  function reviewBox(item: VaultProduct, sizeList: string[], sized: boolean) {
    const order = reviewableOrder(vault, orders, viewer.uid, item.id)
    if (!order) return null
    if (!reviewOpen) return <div className="vault-review-invite"><div><strong>You got this one.</strong><p>{reward > 0 ? `Tell people how it is and get ${reward} X-Coins for your first review.` : 'Tell people how it is.'}</p></div>
      <button type="button" className="vault-btn primary" onClick={() => setReviewOpen(true)}>Write a review</button></div>
    return <ReviewForm sized={sized} sizes={sizeList} reward={reward} onCancel={() => setReviewOpen(false)} onSubmit={input => {
      const result = props.onReview(item.id, input)
      if (!result.ok) return result.message
      setReviewOpen(false); say(result.reward > 0 ? `Review published · +${result.reward} X-Coins` : 'Review published'); return null
    }} />
  }

  const shown = mine.find(order => order.id === orderId)
  const orderView = !shown ? <div className="vault-empty"><p>That order isn’t here anymore.</p><button type="button" className="vault-btn secondary" onClick={() => go('orders')}>Your orders</button></div> : (() => {
    const order = shown, pre = !!order.preorderOf
    const steps: [string, string][] = pre ? [['preordered', 'Pre-ordered'], ['production', 'In production'], ['shipped', 'Shipped'], ['delivered', 'Delivered']] : [['placed', 'Ordered'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']]
    const at = steps.findIndex(([key]) => key === order.status)
    const canReview = order.productId && reviewableOrder(vault, orders, viewer.uid, order.productId)?.id === order.id
    const address = order.shipTo ?? (saved ? shippingLines(saved) : null), sent = order.status === 'shipped' || order.status === 'delivered'
    return <div className="vault-order-detail">
      <div className="vault-order-head">{art(order)}<div className="min-w-0"><h1 className="vault-page-title">{order.itemLabel}</h1>
        <p>{[order.detail, order.qty ? `Qty ${order.qty}` : '', order.storefront && `${order.storefront} storefront`].filter(Boolean).join(' · ')}</p>
        <p className="text-sm text-muted">Placed {placedDay(order.placedAt)} · <Price amount={order.price} /></p></div>{statusChip(order)}</div>
      {order.status === 'refunded' ? <div className="vault-note"><strong>Refunded</strong><p>Your X-Coins are back in your balance.</p></div>
        : <ol className="vault-order-steps" aria-label="Order progress">{steps.map(([key, label], i) => <li key={key} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}><span className="vault-step-dot" aria-hidden="true" /><span>{label}</span></li>)}</ol>}
      {(order.code || order.status === 'shipped') && <div className="vault-note"><strong>Tracking</strong><p>{order.code ? <>Tracking code <b className="vault-code">{order.code}</b></> : 'Shipped. The tracking code is coming soon.'}</p></div>}
      {order.status === 'placed' && <p className="text-sm text-muted">The Vault team packs it next. This page updates at each step.</p>}
      {pre && order.status === 'preordered' && <p className="text-sm text-muted">It ships once the X-Starter goal is reached. If the goal is missed, your X-Coins come back.</p>}
      {(order.giftUid || address || !sent) && <div className="vault-note"><strong>{order.giftUid ? 'Gift' : 'Ships to'}</strong>{order.giftUid ? <p>For {data.people.find(p => p.uid === order.giftUid)?.displayName}. We ask them for their address in their Inbox.</p>
        : address ? <p className="vault-address">{address.map(line => <span key={line}>{line}</span>)}</p> : <p>No address saved.</p>}</div>}
      {canReview && <div className="vault-review-invite"><div><strong>How is it?</strong><p>{reward > 0 ? `Review it and get ${reward} X-Coins.` : 'Leave a review for the next person.'}</p></div><button type="button" className="vault-btn primary" onClick={() => reviewFromOrder(order.productId!)}>Write a review</button></div>}
    </div>
  })()

  const starters = items.filter(p => vault.starter[p.id])
  const starterView = <>{starterCard(true)}
    <ol className="vault-steps"><li><strong>Pre-order</strong><span>Pay with X-Coins, like any Vault item.</span></li><li><strong>Watch the goal</strong><span>Every pre-order counts. Share it in the Feed.</span></li><li><strong>Made or refunded</strong><span>Goal reached: it gets made and ships. Missed: your X-Coins come back.</span></li></ol>
    <h2 className="vault-h2">{storefront} pre-orders</h2>
    {starters.length ? <div className="vault-starter-list">{starters.map(p => <article key={p.id} className="vault-starter-row"><button type="button" onClick={() => choose(p, 'product')} className="vault-starter-link"><VaultImg src={p.styles[0].photos[0].src} /><span className="vault-starter-copy"><strong>{p.name}</strong><Price amount={lowestPrice(p)} /></span></button><StarterProgress vault={vault} orders={orders} productId={p.id} compact /></article>)}</div>
      : <div className="vault-empty"><p>No pre-orders in {storefront} right now.</p>{storefront !== 'Global' && <button type="button" className="vault-btn secondary" onClick={() => switchStore('Global')}>See Global pre-orders</button>}</div>}
  </>

  const tabs: [View, string][] = [['home', 'Shop'], ['starter', 'X-Starter'], ...(canManage ? [['manage', 'Manage'] as [View, string]] : [])]
  const tabOf = (v: View): View => v === 'product' ? (origin === 'browse' ? 'home' : origin) : v === 'browse' ? 'home' : v === 'cart' || v === 'checkout' || v === 'done' ? 'cart' : v
  const back: Partial<Record<View, [View, string]>> = { product: [origin, ORIGIN_LABEL[origin]], checkout: ['cart', 'Cart'], order: ['orders', 'Your orders'] }

  const tabRow = tabs.map(([id, label]) => <button key={id} role="tab" type="button" className={id === 'manage' ? 'vault-manage-tab' : ''} aria-label={id === 'manage' ? 'Manage the Vault' : undefined} aria-selected={tabOf(view) === id} onClick={() => { if (id === 'manage') setManageTab('Orders'); go(id) }}>{id === 'manage' ? <><SettingsIcon size={17} /><span>{label}</span></> : label}</button>)
  const shipsTo = (cls: string) => <Dropdown className={`vault-ships ${cls}`} label="Ships to" value={storefront} options={STOREFRONTS.map(name => ({ value: name, label: name, hint: vault.stores[name].shipsTo }))} onPick={value => switchStore(value as Storefront)} />
  const ordersButton = (cls: string) => <button type="button" className={`vault-tool ${cls}`} aria-pressed={view === 'orders' || view === 'order'} onClick={() => go('orders')}><BoxIcon size={18} /><span>Orders</span></button>
  const cartButton = <button type="button" className="vault-tool cart" aria-pressed={tabOf(view) === 'cart'} onClick={() => go('cart')} aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}><span>Cart</span><b>{count}</b></button>
  return <div className={`space-content vault-experience vault-space mx-auto w-full max-w-[1040px] view-${view}`}>
    {slot && createPortal(<div className="vault-slot">
      <div role="tablist" aria-label="The Vault" className="vault-tabs no-scrollbar wide-only">{tabRow}</div>
      <span className="vault-slot-gap" />
      {shipsTo('wide-only')}
      {ordersButton('wide-only')}
      {cartButton}
    </div>, slot)}
    <div className="vault-subbar">
      <div role="tablist" aria-label="The Vault" className="vault-tabs no-scrollbar">{tabRow}</div>
      <div className="vault-subbar-tools">{shipsTo('')}{ordersButton('')}</div>
    </div>
    {back[view] && <button type="button" className="vault-back" onClick={() => go(back[view]![0])}>‹ {back[view]![1]}</button>}
    {notice && <p role="status" className="vault-notice">{notice}</p>}
    <div className="vault-view">
      {view === 'home' && homeView}
      {view === 'product' && detail(false)}
      {view === 'cart' && <><h1 className="vault-page-title">Your cart <span>· {storefront}</span></h1>{cartView}</>}
      {view === 'checkout' && <><h1 className="vault-page-title">Checkout <span>· {storefront}</span></h1>{checkoutView}</>}
      {view === 'done' && doneView}
      {view === 'orders' && ordersView}
      {view === 'order' && orderView}
      {view === 'starter' && starterView}
      {view === 'manage' && canManage && <VaultManage key={manageTab} initialTab={manageTab} data={data} world={world} state={state} viewer={viewer} onVault={onVault} onOrderStatus={props.onOrderStatus} onCloseStarter={props.onCloseStarter} say={say} />}
    </div>
    {quick && product && <Sheet title={product.name} returnFocus={quick} onClose={() => setQuick(null)} className="vault-quick-sheet" wide>{detail(true)}</Sheet>}
    {guide && style && guideFor(style, pick.fit) && <SizeGuideSheet title={[pick.fit, style.name].filter(Boolean).join(' ')} guide={guideFor(style, pick.fit)!.guide} unit={shownUnit} onUnit={setUnit} opener={guide} onClose={() => setGuide(null)} />}
    {shipping && <Sheet title="Where should we ship it?" className="vault-ship-sheet" returnFocus={shipping} onClose={() => setShipping(null)}><ShippingForm saved={saved ?? undefined} onCancel={() => setShipping(null)} onSave={details => { const result = props.onSave(details); if (!result) setShipping(null); return result }} /></Sheet>}
    {toast && <Toast key={toast.id} message={toast.text} action={toast.action} />}
  </div>
}
