import { useState } from 'react'
import type { ItemCategory, ItemDefinition, LedgerWhy, Person } from '../types'
import { itemCategories, itemCategory, itemInventory, productImages, releaseLedger } from '../services/releaseItems'
import { itemsFor, type SocialState, type SocialWorld } from '../services/socialState'
import { DEMO_NOW } from '../services/feedLogic'
import ItemIcon from './ItemIcon'
import ReleaseImage from './ReleaseImage'
import Sheet from './Sheet'
import Avatar from './Avatar'
import { LockIcon } from './icons'

const reasons: Record<LedgerWhy, string> = {
  thanks_received: 'Thanks received', thanks_sent: 'Thanks sent', reward: 'Challenge reward',
  space_spend: 'Space purchase', space_give: 'Space gift', admin_correction: 'Balance adjustment', vault_refund: 'Vault refund', vault_review: 'Review reward',
  season_end: 'Season items expired', vault_order: 'Vault item received',
}
const categories = Object.keys(itemCategories) as ItemCategory[]
const dateLabel = (value: string, options: Intl.DateTimeFormatOptions = { day:'numeric', month:'short' }) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone:'UTC' }).format(new Date(value))
const today = new Date(DEMO_NOW).toISOString().slice(0,10)
const statusLabel = (status:string) => ({ placed:'Ordered', shipped:'Shipped', delivered:'Delivered', planted:'Planted' })[status] ?? status

export default function YourItems({ world, state, viewer, owner, tab, onTab, onVault, onOrders, onPost, onBack }: {
  world: SocialWorld; state: SocialState; viewer: Person; owner: Person; tab: 'items' | 'ledger'
  onTab(tab: 'items' | 'ledger'): void; onVault(opener: HTMLElement): void
  onOrders(opener: HTMLElement): void; onPost(id: string, opener: HTMLElement): void; onBack(): void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [direction, setDirection] = useState('all')
  const [picker, setPicker] = useState<HTMLElement | null>(null)
  const [flowPicker, setFlowPicker] = useState<HTMLElement | null>(null)
  const [itemQuery, setItemQuery] = useState('')
  const inventory = itemInventory(world, state, viewer, owner.uid)
  const known = new Map<string, ItemDefinition>([...itemsFor(world, state), ...inventory].map(item => [item.id, item]))
  const ledger = releaseLedger(world, state, viewer, owner.uid).filter(entry =>
    (!filter || entry.itemTypeId === filter) && (direction === 'all' || (direction === 'in' ? entry.delta > 0 : entry.delta < 0)))
  const days = [...new Set(ledger.map(entry => entry.publishedAt?.slice(0, 10) ?? ''))]
  const find = (name: string, term: string) => name.toLowerCase().includes(term.trim().toLowerCase())
  return <section className="release-layout your-items">
    <div className="release-heading">
      <button type="button" className="fr-back fr-phone-back" aria-label="Back from Your items" onClick={onBack}>‹</button><h1>{viewer.uid === owner.uid ? 'Your items' : `${owner.displayName}’s items`}</h1><span className="release-tag ok"><LockIcon size={11}/>Only you and admins</span>
      {tab === 'items' && <input className="release-field fr-filter-search" aria-label="Find an item" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find an item"/>}
    </div>
    <div className="release-columns"><div>
      <nav className="release-tabs" aria-label="Your items">
        <button type="button" aria-current={tab === 'items' ? 'page' : undefined} onClick={() => onTab('items')}>Items · {inventory.length}</button>
        <button type="button" aria-current={tab === 'ledger' ? 'page' : undefined} onClick={() => onTab('ledger')}>History</button>
      </nav>
      {tab === 'items' && <>{categories.map(category => {
        const rows = inventory.filter(item => itemCategory(item) === category && find(item.name, query))
        return rows.length > 0 && <section key={category} className="release-group">
          <header><h2>{itemCategories[category]}</h2><span className="release-tag">{rows.length}</span>
            {category === 'vault' && viewer.uid === owner.uid && <button type="button" className="release-link" onClick={e => onOrders(e.currentTarget)}>Your orders ›</button>}
          </header>
          <ul className="release-item-grid">{rows.map(item => <li key={item.order?.id ?? item.id} className="release-card release-item" data-zero={!item.held} data-store={!!item.order}>
            {item.order ? <>{productImages[item.name] ? <ReleaseImage {...productImages[item.name]}/> : <div className="release-product-icon"><ItemIcon still icon={item.icon} size={30}/></div>}<div><strong>{item.name}</strong><p data-status={item.order.status}>{item.order.statusLabel ?? `${statusLabel(item.order.status)} ${dateLabel(item.order.placedAt,
                item.order.status === 'delivered' ? {month:'short',year:'numeric'} : undefined)}`}</p></div></>
              : <><ItemIcon still icon={item.icon} size={30}/><div><b>{item.held.toLocaleString('en-US')}</b><p>{item.name}</p>
                {item.showInTopBar && <small className="fr-tag gold">Top bar</small>}{item.season && <small className="fr-tag bad">Gone after {item.season}</small>}</div></>}
          </li>)}</ul>
        </section>
      })}{!inventory.some(item => find(item.name, query)) && <p role="status" className="release-card release-empty">{query ? 'No items match your search.' : 'Items you earn and order will show up here.'}</p>}</>}
      {tab === 'ledger' && <>
        <div className="release-filters"><button type="button" className="fr-chip" aria-haspopup="dialog" onClick={e => { setItemQuery(''); setPicker(e.currentTarget) }}>{known.get(filter)?.name ?? 'All items'} ▾</button>
          <button type="button" className="fr-chip" aria-haspopup="dialog" onClick={e => setFlowPicker(e.currentTarget)}>{direction === 'all' ? 'In and out' : direction === 'in' ? 'In' : 'Out'} ▾</button></div>
        {days.map(day => <section key={day} className="release-group ledger-day"><header><h2 className="fr-k">{day === today ? 'Today' : day ? dateLabel(day,{weekday:'short',month:'short',day:'numeric'}) : 'Earlier'}</h2></header>
          <ul className="release-list">{ledger.filter(entry => (entry.publishedAt?.slice(0,10) ?? '') === day).map(entry => {
            const item = known.get(entry.itemTypeId)
            const order = entry.orderId ? [...(world.orders ?? []),...state.orders].find(order => order.id === entry.orderId) : undefined
            const picture = order && productImages[order.itemLabel]
            const name = entry.title ?? (entry.why === 'vault_order' ? order?.itemLabel ?? entry.reason : reasons[entry.why])
            const actor = world.people?.find(person => person.uid === entry.otherUid)
            const subtitle = entry.why === 'vault_order' && order ? `From the Vault · ${statusLabel(order.status).toLowerCase()}`
              : entry.reason || [item?.name, actor?.displayName].filter(Boolean).join(' · ')
            const quantity = entry.balanceAfter.toLocaleString('en-US')
            const after = entry.why === 'vault_order' && order ? statusLabel(order.status) : entry.itemTypeId === 'trivia_key' ? quantity + ' keys'
              : entry.itemTypeId === 'candy_cane' ? quantity + ' canes' : quantity
            return <li key={entry.id} className="release-card ledger-line">
              {picture ? <ReleaseImage {...picture} className={`ledger-product ${picture.className ?? ''}`} alt=""/> : actor && entry.itemTypeId === 'xcoin' && entry.delta > 0 ? <Avatar uid={actor.uid} name={actor.displayName} size={34}/> : <ItemIcon still icon={item?.icon} size={30}/>}
              <div><strong>{name}</strong><p>{subtitle}</p>
                {entry.refType === 'post' && <button type="button" className="release-link" onClick={e => onPost(entry.refId,e.currentTarget)}>Open post</button>}</div>
              <div className="ledger-amount"><strong data-in={entry.delta > 0}>{entry.delta > 0 ? '+' : '−'}{Math.abs(entry.delta).toLocaleString('en-US')}</strong><p>{after}</p></div></li>
          })}</ul></section>)}
        {!ledger.length && <p className="release-card release-empty" role="status">No item moves to show.{filter && <button type="button" className="release-link ml-2" onClick={() => setFilter('')}>Show all items</button>}</p>}
      </>}
    </div><aside className="release-aside">
      <section className="release-card"><h2>On your top bar</h2><div className="release-item-key" aria-label="Pinned items">{itemsFor(world,state).filter(item => item.showInTopBar).map(item => <ItemIcon key={item.id} icon={item.icon} size={24} still />)}</div><p><strong>{itemsFor(world,state).filter(item => item.showInTopBar).map(item => item.name).join(', ')}</strong></p><p>Admins pick what shows there. Everything else lives here.</p></section>
      <section className="release-card"><h2>How this page stays tidy</h2><p>Items you’ve held appear here. Season items go away when their season ends and leave a line in your history.</p></section>
      <button type="button" className="fr-btn gh" onClick={e => onVault(e.currentTarget)}>Go to the Vault <span aria-hidden="true">→</span></button>
    </aside></div>
    {flowPicker && <Sheet className="release-sheet" title="History direction" returnFocus={flowPicker} onClose={() => setFlowPicker(null)}>
      {([['all','In and out'],['in','In'],['out','Out']] as const).map(([id,label]) => <button type="button" key={id} className="release-picker-row" aria-pressed={direction === id} onClick={() => { setDirection(id); setFlowPicker(null) }}>{label}</button>)}
    </Sheet>}
    {picker && <Sheet className="release-sheet" title="All items" returnFocus={picker} onClose={() => setPicker(null)}>
      <input className="release-field" aria-label="Search items" placeholder="Find an item" value={itemQuery} onChange={e => setItemQuery(e.target.value)}/>
      <button className="release-picker-row" onClick={() => { setFilter(''); setPicker(null) }}>All items</button>
      {categories.map(category => {
        const options = [...known.values()].filter(item => itemCategory(item) === category && find(item.name,itemQuery))
        return options.length > 0 && <section key={category} className="release-group"><header><h2>{itemCategories[category]}</h2></header>
          {options.map(item => <button type="button" key={item.id} className="release-picker-row" aria-pressed={filter === item.id} onClick={() => { setFilter(item.id); setPicker(null) }}><ItemIcon still icon={item.icon} size={23}/>{item.name}</button>)}
        </section>
      })}
    </Sheet>}
  </section>
}
