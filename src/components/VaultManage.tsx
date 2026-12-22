import { useMemo, useRef, useState } from 'react'
import type { DemoData } from '../mock/mockData'
import type { Person } from '../types'
import { vaultOrders, type SocialState, type SocialWorld } from '../services/socialState'
import { productImages } from '../services/releaseItems'
import ReleaseImage from './ReleaseImage'
import { CATEGORIES, COLLECTIONS, featureOpens, localDay, MAX_REVIEW_REWARD, REVIEW_REWARD, reviewRewardOf, starterNote, starterTotals, moveFeature, newProduct, ORDER_STEPS, orderStatusLabel, removeFeature, saveFeature, saveProduct, saveStarter, saveStore, STOREFRONTS, vaultOf,
  type Storefront, type VaultFeature, type VaultProduct, type VaultStarter, type VaultState, type VaultStyle } from '../services/vault'
import { Chips, coins, DiscardBar, LimitField, StarterProgress, VaultImg } from './VaultParts'
import Sheet from './Sheet'
import VaultBannerEditor from './VaultBannerEditor'
import { useDiscardGuard } from './useDiscardGuard'
import { SearchIcon } from './icons'

type Tab = 'Orders' | 'Products' | 'Banners' | 'X-Starter' | 'Storefronts'
interface Props {
  data: DemoData; world: SocialWorld; state: SocialState; viewer: Person
  onVault(change: (vault: VaultState) => VaultState): void
  onOrderStatus(orderId: string, status: string, tracking: string): string | null
  onCloseStarter(productId: string, outcome: 'made' | 'cancelled'): { ok: true; message: string } | { ok: false; message: string }
  /** The Vault's own toast, so a confirmation shows wherever the page is scrolled. */
  say(line: string): void
}
const plural = (n: number) => `${coins(n)} ${n === 1 ? 'pre-order' : 'pre-orders'}`
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const allPhotos = (vault: VaultState) => [...new Set([...vault.products.flatMap(p => p.styles.flatMap(s => [...s.photos.map(ph => ph.src), ...(s.fits ?? []).flatMap(f => f.colors.flatMap(c => c.photos.map(ph => ph.src)))]))])]

/** Manage the Vault: what Creative Services' wireframe left out. Admins and the Vault team see it inside the Space. */
export default function VaultManage({ data, world, state, viewer, onVault, onOrderStatus, onCloseStarter, say, initialTab = 'Orders' }: Props & { initialTab?: Tab }) {
  const vault = vaultOf(state)
  const [tab, setTab] = useState<Tab>(initialTab)
  return <section className="vault-manage" aria-label="Manage the Vault">
    <div className="vault-manage-head"><h1 className="vault-page-title">Manage the Vault</h1><p className="text-sm text-muted">{viewer.displayName} · changes show to everyone right away in this demo.</p></div>
    <Chips label="Manage" values={['Orders', 'Products', 'Banners', 'X-Starter', 'Storefronts'] as const} value={tab} onPick={setTab} />
    {tab === 'Orders' && <Orders data={data} world={world} state={state} vault={vault} onOrderStatus={onOrderStatus} say={say} />}
    {tab === 'Products' && <Products vault={vault} onVault={onVault} say={say} />}
    {tab === 'Banners' && <Banners vault={vault} onVault={onVault} say={say} />}
    {tab === 'X-Starter' && <Starters state={state} world={world} vault={vault} onVault={onVault} onCloseStarter={onCloseStarter} say={say} />}
    {tab === 'Storefronts' && <Stores vault={vault} onVault={onVault} say={say} />}
  </section>
}

function Orders({ data, world, state, vault, onOrderStatus, say }: { data: DemoData; world: SocialWorld; state: SocialState; vault: VaultState; onOrderStatus: Props['onOrderStatus']; say(line: string): void }) {
  const [filter, setFilter] = useState<'To do' | 'Shipped' | 'Done' | 'All'>('To do')
  const [tracking, setTracking] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const rows = vaultOrders(world, state).filter(order => order.spaceId === 'vault' && !order.openingInventory).map(order => ({ ...order, status: vault.orderStatus[order.id]?.status ?? order.status, code: vault.orderStatus[order.id]?.tracking }))
    .filter(order => filter === 'All' || (filter === 'To do' ? ['placed', 'packed'].includes(order.status) : filter === 'Shipped' ? order.status === 'shipped' : ['delivered', 'refunded', 'preordered', 'production'].includes(order.status)))
    .reverse()
  const name = (uid: string) => data.people.find(person => person.uid === uid)?.displayName ?? 'Someone'
  const move = (id: string, status: string) => {
    const error = onOrderStatus(id, status, tracking[id] ?? '')
    setErrors(e => ({ ...e, [id]: error ?? '' }))
    const order = vaultOrders(world, state).find(row => row.id === id)
    if (!error) say(`${order?.itemLabel} for ${name(order?.uid ?? '')} is now ${orderStatusLabel(status).toLowerCase()}.`)
  }
  return <div className="vault-manage-panel">
    <Chips label="Show orders" values={['To do', 'Shipped', 'Done', 'All'] as const} value={filter} onPick={setFilter} />
    <p className="text-xs text-muted mt-2">Addresses stay in each person’s private details. Pre-orders wait here until their X-Starter closes.</p>
    {rows.length ? <ul className="vault-admin-list">{rows.map(order => <li key={order.id}>
      {order.art ? <VaultImg src={order.art} className="vault-line-art" /> : productImages[order.itemLabel] ? <ReleaseImage {...productImages[order.itemLabel]} alt="" className="vault-line-art release" /> : <span className="vault-line-art placeholder" aria-hidden="true" />}
      <div className="min-w-0"><strong>{order.itemLabel}</strong><span>{[order.detail, starterNote(order), `${name(order.uid)}${order.giftUid ? ` → gift for ${name(order.giftUid)}` : ''}`, order.storefront ?? 'Global', day(order.placedAt)].filter(Boolean).join(' · ')}</span>
        <span className={`vault-status s-${order.status}`}>{orderStatusLabel(order.status)}{order.code ? ` · ${order.code}` : ''}</span></div>
      <div className="vault-admin-actions">
        {['placed', 'packed', 'shipped'].includes(order.status) ? <>
          {order.status === 'packed' && <label className="vault-inline-field"><span className="sr-only">Tracking code for {order.id}</span><input placeholder="Tracking code" value={tracking[order.id] ?? ''} onChange={e => setTracking(t => ({ ...t, [order.id]: e.target.value }))} /></label>}
          <button type="button" className="vault-btn primary small" onClick={() => move(order.id, ORDER_STEPS[ORDER_STEPS.indexOf(order.status as typeof ORDER_STEPS[number]) + 1])}>{order.status === 'placed' ? 'Mark packed' : order.status === 'packed' ? 'Mark shipped' : 'Mark delivered'}</button></>
          : <span className="text-xs text-muted">{order.status === 'preordered' ? 'Waiting on X-Starter' : 'Nothing to do'}</span>}
        {errors[order.id] && <p role="alert" className="vault-error">{errors[order.id]}</p>}
      </div></li>)}</ul> : <p className="vault-empty-line">Nothing here. {filter === 'To do' ? 'Every order is packed and on its way.' : ''}</p>}
  </div>
}

function Products({ vault, onVault, say }: { vault: VaultState; onVault: Props['onVault']; say(line: string): void }) {
  const [query, setQuery] = useState('')
  const [edit, setEdit] = useState<{ product: VaultProduct; opener: HTMLElement; isNew: boolean } | null>(null)
  const rows = vault.products.filter(p => `${p.name} ${p.collection} ${p.styles.map(s => s.category).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="vault-manage-panel">
    <div className="vault-manage-row"><label className="emoji-search"><SearchIcon size={17} /><input type="search" aria-label="Search products" placeholder="Search products" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <button type="button" className="vault-btn primary" onClick={e => setEdit({ product: newProduct('desk-mat'), opener: e.currentTarget, isNew: true })}>+ Add product</button></div>
    <ul className="vault-admin-list">{rows.map(p => <li key={p.id}><VaultImg src={p.styles[0].photos[0]?.src ?? 'xlbl'} className="vault-line-art" />
      <div className="min-w-0"><strong>{p.name}{p.hidden && <span className="vault-status s-hidden">Hidden</span>}</strong>
        <span>{p.styles.map(s => `${s.name} ${coins(s.price)}${s.stock === null ? '' : ` · ${s.stock} left`}`).join(' · ')}</span>
        <span>{p.storefronts.join(' + ')}{p.collection ? ` · ${p.collection}` : ''}</span></div>
      <div className="vault-admin-actions"><button type="button" className="vault-btn secondary small" onClick={e => setEdit({ product: structuredClone(p), opener: e.currentTarget, isNew: false })}>Edit</button></div></li>)}</ul>
    {edit && <ProductSheet vault={vault} start={edit.product} isNew={edit.isNew} opener={edit.opener} onClose={() => setEdit(null)} onSave={product => {
      let error = ''
      onVault(current => { const result = saveProduct(current, product); error = result.error; return result.vault })
      if (!error) { setEdit(null); say(`${product.name} saved.${product.hidden ? ' It stays hidden until you show it.' : ''}`) }
      return error
    }} />}
  </div>
}

function ProductSheet({ vault, start, isNew, opener, onClose, onSave }: { vault: VaultState; start: VaultProduct; isNew: boolean; opener: HTMLElement; onClose(): void; onSave(product: VaultProduct): string }) {
  const guard = useDiscardGuard(start, onClose)
  const [p, setProduct] = useState(start), [error, setError] = useState(''), [photoFor, setPhotoFor] = useState<number | null>(null)
  const setP = (next: VaultProduct) => { setProduct(next); guard.track(next) }
  const photos = useMemo(() => allPhotos(vault), [vault])
  const setStyle = (i: number, patch: Partial<VaultStyle>) => setP({ ...p, styles: p.styles.map((s, j) => j === i ? { ...s, ...patch } : s) })
  const num = (value: string) => value.trim() === '' ? null : Number(value)
  return <Sheet title={isNew ? 'Add product' : `Edit ${start.name}`} returnFocus={opener} onClose={guard.close} className="vault-edit-sheet" wide>
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); setError(onSave(p)) }}>
      <LimitField label="Name" required max={60} value={p.name} onChange={name => setP({ ...p, name })} />
      <LimitField label="One line about it" max={140} value={p.description} onChange={description => setP({ ...p, description })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-field">Collection<select value={p.collection} onChange={e => setP({ ...p, collection: e.target.value })}><option value="">None</option>{COLLECTIONS.map(c => <option key={c}>{c}</option>)}</select></label>
        <fieldset className="space-field"><legend>Storefronts</legend><div className="vault-checks">{STOREFRONTS.map(s => <label key={s}><input type="checkbox" checked={p.storefronts.includes(s)} onChange={e => setP({ ...p, storefronts: e.target.checked ? [...p.storefronts, s] : p.storefronts.filter(x => x !== s) })} /> {s}</label>)}</div></fieldset>
      </div>
      <label className="vault-switch"><input type="checkbox" checked={!p.hidden} onChange={e => setP({ ...p, hidden: !e.target.checked })} /> Show it in the Vault</label>
      {p.styles.map((s, i) => <fieldset key={i} className="vault-style-edit"><legend>{p.styles.length > 1 ? `${s.name}` : 'Price and stock'}</legend>
        <div className="vault-style-photo"><VaultImg src={s.photos[0]?.src ?? 'xlbl'} /><button type="button" className="vault-link" onClick={() => setPhotoFor(photoFor === i ? null : i)}>{photoFor === i ? 'Done' : 'Change photo'}</button></div>
        {photoFor === i && <div className="vault-photo-pick" role="group" aria-label="Pick a photo">{photos.map(src => <button key={src} type="button" aria-pressed={s.photos[0]?.src === src} onClick={() => setStyle(i, { photos: [{ label: 'Product', src }, ...s.photos.filter(ph => ph.src !== src).slice(0, s.photos.length > 1 ? s.photos.length - 1 : 0)] })}><VaultImg src={src} /></button>)}</div>}
        <div className="grid gap-3 sm:grid-cols-4">
          {isNew && <label className="space-field">Category<select value={s.category} onChange={e => setStyle(i, { category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>}
          <label className="space-field">Price<input inputMode="numeric" value={s.price || ''} onChange={e => setStyle(i, { price: Number(e.target.value.replace(/\D/g, '')) })} /></label>
          <label className="space-field">Old price<input inputMode="numeric" placeholder="Not on sale" value={s.was ?? ''} onChange={e => setStyle(i, { was: num(e.target.value.replace(/\D/g, '')) })} /></label>
          <label className="space-field">Stock<input inputMode="numeric" placeholder="No limit" value={s.stock ?? ''} onChange={e => setStyle(i, { stock: num(e.target.value.replace(/\D/g, '')) })} /></label>
        </div>
        {(s.sizes ?? s.fits) && <div className="vault-checks"><span className="text-xs text-muted">Sizes on sale</span>{[...new Set(s.sizes ?? ['S', 'M', 'L', 'XL'])].filter(size => size !== 'One size').map(size => <label key={size}><input type="checkbox" checked={!s.offSizes.includes(size)} onChange={e => setStyle(i, { offSizes: e.target.checked ? s.offSizes.filter(x => x !== size) : [...s.offSizes, size] })} /> {size}</label>)}</div>}
      </fieldset>)}
      {error && <p role="alert" className="vault-error">{error}</p>}
      <div className="banner-save-actions"><button type="button" onClick={guard.close}>Cancel</button><button className="primary-button">Save product</button></div>
    </form>
    <DiscardBar guard={guard} />
  </Sheet>
}

function Banners({ vault, onVault, say }: { vault: VaultState; onVault: Props['onVault']; say(line: string): void }) {
  const [store, setStore] = useState<Storefront>('Global')
  const [edit, setEdit] = useState<{ feature: VaultFeature; opener: HTMLElement } | null>(null)
  const [confirm, setConfirm] = useState('')
  const list = vault.featured[store]
  return <div className="vault-manage-panel">
    <div className="vault-manage-row"><Chips label="Storefront" values={STOREFRONTS} value={store} onPick={setStore} />
      <button type="button" className="vault-btn primary" disabled={list.length >= 3} onClick={e => setEdit({ feature: { id: `f-${Date.now().toString(36)}`, collection: '', eyebrow: 'New in', title: '', line: '', image: 'xstarter-hero', target: 'starter', buttonText: 'See pre-orders', buttonColor: 'white' }, opener: e.currentTarget })}>+ Add banner</button></div>
    <p className="text-xs text-muted mt-2">They take turns in the banner at the top of Shop, in this order, 5 seconds each. Up to 3.</p>
    <ul className="vault-admin-list">{list.map((f, i) => <li key={f.id}><VaultImg src={f.image} className="vault-line-art wide" />
      <div className="min-w-0"><strong>{f.title}{i === 0 && <span className="vault-status s-placed">Shows first</span>}</strong><span>{[f.eyebrow, f.line].filter(Boolean).join(' · ')}</span><span>{featureOpens(f)}</span></div>
      <div className="vault-admin-actions">
        {confirm === f.id ? <span className="scheduled-actions"><button type="button" className="sched-btn sched-danger" onClick={() => { onVault(v => removeFeature(v, store, f.id)); setConfirm(''); say('Banner removed.') }}>Remove</button><button type="button" className="sched-btn sched-secondary" onClick={() => setConfirm('')}>Keep it</button></span> : <>
          <button type="button" className="vault-icon-btn" aria-label={`Move ${f.title} up`} disabled={i === 0} onClick={() => onVault(v => moveFeature(v, store, f.id, -1))}>↑</button>
          <button type="button" className="vault-icon-btn" aria-label={`Move ${f.title} down`} disabled={i === list.length - 1} onClick={() => onVault(v => moveFeature(v, store, f.id, 1))}>↓</button>
          <button type="button" className="vault-btn secondary small" onClick={e => setEdit({ feature: { ...f }, opener: e.currentTarget })}>Edit</button>
          <button type="button" className="admin-text-action text-red" onClick={() => setConfirm(f.id)}>Remove</button></>}
      </div></li>)}</ul>
    {edit && <BannerSheet vault={vault} store={store} start={edit.feature} opener={edit.opener} onClose={() => setEdit(null)} onSave={feature => {
      let error = ''
      onVault(current => { const result = saveFeature(current, store, feature); error = result.error; return result.vault })
      if (!error) { setEdit(null); say(`${feature.title} saved for ${store}.`) }
      return error
    }} />}
  </div>
}

function BannerSheet({ vault, store, start, opener, onClose, onSave }: { vault: VaultState; store: Storefront; start: VaultFeature; opener: HTMLElement; onClose(): void; onSave(feature: VaultFeature): string }) {
  const create = !vault.featured[store].some(row => row.id === start.id)
  const guard = useDiscardGuard(start, onClose)
  return <Sheet title={create ? 'Add banner' : `Edit ${start.title}`} returnFocus={opener} onClose={guard.close} className="vault-edit-sheet" wide>
    <VaultBannerEditor vault={vault} start={start} create={create} storefront={store} onChange={guard.track} onSave={onSave} onCancel={guard.close} />
    <DiscardBar guard={guard} />
  </Sheet>
}

function Starters({ world, state, vault, onVault, onCloseStarter, say }: { world: SocialWorld; state: SocialState; vault: VaultState; onVault: Props['onVault']; onCloseStarter: Props['onCloseStarter']; say(line: string): void }) {
  const orders = [...(world.orders ?? []), ...state.orders]
  const [edit, setEdit] = useState<{ productId: string; campaign: VaultStarter; opener: HTMLElement } | null>(null)
  const [closing, setClosing] = useState<{ id: string; outcome: 'made' | 'cancelled' } | null>(null)
  // The confirm buttons appear where the first one was, so a double click must not reach them.
  const askedAt = useRef(0)
  const ask = (id: string, outcome: 'made' | 'cancelled') => { askedAt.current = performance.now(); setClosing({ id, outcome }) }
  const confirm = (id: string, outcome: 'made' | 'cancelled') => {
    if (performance.now() - askedAt.current < 600) return
    const result = onCloseStarter(id, outcome); setClosing(null); say(result.message)
  }
  const ids = Object.keys(vault.starter)
  const free = vault.products.filter(p => !vault.starter[p.id])
  return <div className="vault-manage-panel">
    <div className="vault-manage-row"><p className="text-sm text-muted">Pre-orders count toward the goal. When the goal is reached you can make it. Call it off and everyone gets their X-Coins back.</p>
      <button type="button" className="vault-btn primary" onClick={e => setEdit({ productId: free[0]?.id ?? '', campaign: { goal: 25, startCount: 0, endsAt: new Date(Date.now() + 30 * 864e5).toISOString(), status: 'open', pitch: 'Help this first run reach its minimum. If it misses, everyone gets their X-Coins back.' }, opener: e.currentTarget })}>+ Start an X-Starter</button></div>
    <ul className="vault-admin-list">{ids.map(id => { const p = vault.products.find(row => row.id === id), c = vault.starter[id]
      if (!p) return null
      const { count, missing, refund } = starterTotals(vault, orders, id)
      return <li key={id} className="tall"><VaultImg src={p.styles[0].photos[0]?.src ?? 'xlbl'} className="vault-line-art" />
        <div className="min-w-0"><strong>{p.name}<span className={`vault-status s-${c.status}`}>{c.status === 'open' ? 'Open' : c.status === 'made' ? 'Made' : 'Called off'}</span></strong>
          <StarterProgress vault={vault} orders={orders} productId={id} compact />
          {c.startCount > 0 && <span>{plural(c.startCount)} came with the demo · {coins(count - c.startCount)} since</span>}
          {c.status === 'open' && missing > 0 && <span id={`starter-missing-${id}`}>You can make it after {missing === 1 ? '1 more pre-order' : `${coins(missing)} more pre-orders`}.</span>}</div>
        <div className="vault-admin-actions">{c.status === 'open' && (closing?.id === id
          ? <div className="vault-confirm scheduled-actions"><span className="text-xs">{closing.outcome === 'made' ? `Moves ${plural(count)} to production.` : count ? `Refunds ${coins(refund)} X-Coins for ${plural(count)}.` : 'No pre-orders to refund.'}</span>
            {/* "Not yet" sits where the first button was: Make it is in the middle of its row, Call it off at the end. */}
            {closing.outcome === 'cancelled' && <button type="button" className="sched-btn sched-danger" onClick={() => confirm(id, 'cancelled')}>Call it off</button>}
            <button type="button" className="sched-btn sched-secondary" onClick={() => setClosing(null)}>Not yet</button>
            {closing.outcome === 'made' && <button type="button" className="sched-btn sched-primary" onClick={() => confirm(id, 'made')}>Make it</button>}</div>
          : <><button type="button" className="vault-btn secondary small" onClick={e => setEdit({ productId: id, campaign: { ...c }, opener: e.currentTarget })}>Edit</button>
            <button type="button" className="vault-btn primary small" disabled={missing > 0} aria-describedby={missing > 0 ? `starter-missing-${id}` : undefined} onClick={() => ask(id, 'made')}>Make it</button>
            <button type="button" className="admin-text-action text-red" onClick={() => ask(id, 'cancelled')}>Call it off</button></>)}</div></li> })}</ul>
    {edit && <StarterSheet vault={vault} free={free} start={edit} onClose={() => setEdit(null)} onSave={(productId, campaign) => {
      let error = ''
      onVault(current => { const result = saveStarter(current, productId, campaign); error = result.error; return result.vault })
      if (!error) { setEdit(null); say(`X-Starter saved for ${vault.products.find(p => p.id === productId)?.name}.`) }
      return error
    }} />}
  </div>
}

function StarterSheet({ vault, free, start, onClose, onSave }: { vault: VaultState; free: VaultProduct[]; start: { productId: string; campaign: VaultStarter; opener: HTMLElement }; onClose(): void; onSave(productId: string, campaign: VaultStarter): string }) {
  const isNew = !vault.starter[start.productId]
  const guard = useDiscardGuard({ productId: start.productId, c: start.campaign }, onClose)
  const [productId, setProductId] = useState(start.productId), [c, setCampaign] = useState(start.campaign), [error, setError] = useState('')
  const setC = (next: VaultStarter) => { setCampaign(next); setError(''); guard.track({ productId, c: next }) }
  const tomorrow = localDay(new Date(Date.now() + 864e5))
  return <Sheet title={isNew ? 'Start an X-Starter' : `Edit ${vault.products.find(p => p.id === productId)?.name} X-Starter`} returnFocus={start.opener} onClose={guard.close} className="vault-edit-sheet">
    <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault(); if (!productId) { setError('Pick a product.'); return } setError(onSave(productId, c)) }}>
      {isNew && <label className="space-field">Product<select value={productId} onChange={e => { setProductId(e.target.value); guard.track({ productId: e.target.value, c }) }}>{free.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
      <div className="grid gap-4 sm:grid-cols-2"><label className="space-field">Goal, in pre-orders<input inputMode="numeric" value={c.goal || ''} onChange={e => setC({ ...c, goal: Number(e.target.value.replace(/\D/g, '')) })} /></label>
        <label className="space-field">Pre-orders close<input type="date" min={tomorrow} value={c.endsAt?.slice(0, 10) ?? ''} onChange={e => setC({ ...c, endsAt: e.target.value ? `${e.target.value}T23:59:00Z` : null })} /></label></div>
      <LimitField label="Why pre-order it" max={160} value={c.pitch} onChange={pitch => setC({ ...c, pitch })} />
      <p className="text-xs text-muted">Members pay when they pre-order. If you call it off, NXTU refunds each one and it shows in their history.</p>
      {error && <p role="alert" className="vault-error">{error}</p>}
      <div className="banner-save-actions"><button type="button" onClick={guard.close}>Cancel</button><button className="primary-button">{isNew ? 'Start it' : 'Save'}</button></div>
    </form>
    <DiscardBar guard={guard} />
  </Sheet>
}

function Stores({ vault, onVault, say }: { vault: VaultState; onVault: Props['onVault']; say(line: string): void }) {
  return <div className="vault-manage-panel"><ul className="vault-store-list">{STOREFRONTS.map(name => { const s = vault.stores[name], count = vault.products.filter(p => !p.hidden && p.storefronts.includes(name)).length
    return <li key={name}><div className="vault-store-head"><strong>{name}</strong><span className="text-xs text-muted">{count} items · Ships to: {s.shipsTo}</span>
      <label className="vault-switch"><input type="checkbox" checked={s.open} onChange={e => { onVault(v => saveStore(v, name, { ...s, open: e.target.checked })); say(`${name} is ${e.target.checked ? 'open' : 'closed'}. ${e.target.checked ? '' : 'People can look around but can’t check out.'}`) }} /> Open for orders</label></div>
      <div className="grid gap-3 sm:grid-cols-2"><ShipsToField value={s.shipsTo} onSave={shipsTo => onVault(v => saveStore(v, name, { ...s, shipsTo }))} />
        <label className="space-field">Size guides start in<select value={s.unit} onChange={e => onVault(v => saveStore(v, name, { ...s, unit: e.target.value as 'in' | 'cm' }))}><option value="in">Inches</option><option value="cm">Centimeters</option></select></label></div>
      {!s.open && <label className="space-field mt-3">What people see while it’s closed<input maxLength={120} placeholder="You can look around. Checkout opens again soon." value={s.closedNote} onChange={e => onVault(v => saveStore(v, name, { ...s, closedNote: e.target.value }))} /></label>}
    </li> })}</ul>
    <section className="vault-review-setting"><div className="vault-store-head"><strong>Reviews</strong><span className="text-xs text-muted">People can review an item once it’s delivered. {reviewRewardOf(vault) > 0 ? `Their first review of each item pays ${reviewRewardOf(vault)} X-Coins.` : 'Reviews don’t pay X-Coins right now.'}</span>
      <label className="vault-switch"><input type="checkbox" checked={reviewRewardOf(vault) > 0} onChange={e => { onVault(v => ({ ...v, reviewReward: e.target.checked ? REVIEW_REWARD : 0 })); say(e.target.checked ? `Reviews pay ${REVIEW_REWARD} X-Coins again.` : 'Reviews no longer pay X-Coins.') }} /> Pay X-Coins for reviews</label></div>
      {reviewRewardOf(vault) > 0 && <RewardField value={reviewRewardOf(vault)} onSave={reviewReward => onVault(v => ({ ...v, reviewReward }))} />}
      <p className="text-xs text-muted mt-2">{(vault.reviews ?? []).length} {(vault.reviews ?? []).length === 1 ? 'review' : 'reviews'} written in this demo.</p></section>
  </div>
}

/** Saves as you type. An empty field asks for a value and keeps the last one, because the Shop menu shows this text. */
function ShipsToField({ value, onSave }: { value: string; onSave(value: string): void }) {
  const [text, setText] = useState(value), empty = !text.trim()
  return <div><LimitField label="Ships to" max={60} value={text} aria-invalid={empty} onChange={next => { setText(next); if (next.trim()) onSave(next) }} onBlur={() => { if (empty) setText(value) }} />
    {empty ? <p role="alert" className="vault-error">Say where it ships. Until you do, people still see “{value}”.</p> : <p className="text-xs text-muted">People see this in the Ships to menu at the top of the Vault.</p>}</div>
}

/** The amount can be empty while you type a new one. Only the checkbox turns paid reviews off. */
function RewardField({ value, onSave }: { value: number; onSave(value: number): void }) {
  const [text, setText] = useState(String(value)), [capped, setCapped] = useState(false)
  const change = (typed: string) => {
    const digits = typed.replace(/\D/g, ''), n = Number(digits), over = n > MAX_REVIEW_REWARD
    setCapped(over); setText(over ? String(MAX_REVIEW_REWARD) : digits)
    if (n > 0) onSave(Math.min(n, MAX_REVIEW_REWARD))
  }
  const missing = !Number(text)
  return <div className="mt-3 max-w-[320px]"><label className="space-field">X-Coins per first review<input inputMode="numeric" value={text} aria-invalid={missing} aria-describedby="review-reward-note" onChange={e => change(e.target.value)} onBlur={() => { if (missing) setText(String(value)) }} /></label>
    <p id="review-reward-note" role="status" className={missing || capped ? 'vault-error' : 'mt-2 text-xs text-muted'}>{missing ? `Type a number from 1 to ${MAX_REVIEW_REWARD}. It stays at ${value} until you do.` : capped ? `${MAX_REVIEW_REWARD} is the most a review can pay.` : `From 1 to ${MAX_REVIEW_REWARD}. Untick the box above to stop paying.`}</p></div>
}
