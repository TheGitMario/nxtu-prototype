import { publicAssetUrl } from '../services/publicAssetUrl'
import { useRef, useState } from 'react'
import type { DemoData } from '../mock/mockData'
import type { Person, SpaceSubmission } from '../types'
import { canSubmitSpace, submissionsFor, type SocialState } from '../services/socialState'
import Sheet from './Sheet'
import ExternalQuickLink from './ExternalQuickLink'
import { PersonIcon, PeopleIcon as GroupIcon, TrophyIcon } from './icons'

const coverArt: Record<string,string> = {vault:'/art/reference-vault.jpg',xforest:'/art/reference-forest.jpg','standin-0':'/art/academy-cover-v2.jpg','standin-1':'/art/reference-santa.jpg','standin-2':'/art/reference-arena.jpg','standin-3':'/art/reference-live.jpg'}

export default function Hub({ active, data, viewer, state, onSpace, onPeople, onGroups, onTrophies, onNotice, onSubmit }: {
  active: boolean; data: DemoData; viewer: Person; state: SocialState; onSpace(id: string, opener: HTMLElement): void; onPeople(): void; onGroups(): void; onTrophies(opener: HTMLElement): void; onNotice(text: string): void
  onSubmit(input: Omit<SpaceSubmission, 'id' | 'uid' | 'status'>, key: string): string | null
}) {
  const [all, setAll] = useState(false)
  const [adding, setAdding] = useState<HTMLElement | null>(null)
  const [name, setName] = useState(''), [link, setLink] = useState(''), [picture, setPicture] = useState('')
  const [bars, setBars] = useState<'bars_on' | 'bars_off'>('bars_on'), [endsAt, setEndsAt] = useState('')
  const [who, setWho] = useState(true), [items, setItems] = useState(false), [limit, setLimit] = useState(0), [error, setError] = useState('')
  const key = useRef('')
  const pending = submissionsFor(data,state).filter(submission => !state.reviews[submission.id] && (submission.uid === viewer.uid || viewer.roles.includes('admin')))
  // Keep the fixture/service contracts intact; this is the requested Hub presentation order.
  const order = ['vault', 'standin-0', 'xforest', 'standin-1', 'standin-2', 'standin-3']
  const spaces = [...data.spaces].sort((a, b) => (order.indexOf(a.id) < 0 ? order.length : order.indexOf(a.id)) - (order.indexOf(b.id) < 0 ? order.length : order.indexOf(b.id)))
  const subtitles: Record<string, string> = { vault: 'Spend your X-Coins', 'standin-0': 'Courses and practice', xforest: 'Plant real trees', 'standin-1': 'Sign-ups close Dec 10', 'standin-2': 'Live Dec 1 to 20', 'standin-3': 'Next show Thu 20:00' }
  const unreadGroups = data.groups.filter(group => group.memberUids.includes(viewer.uid) && group.hasNewFor.includes(viewer.uid)).length
  return <div className="hub-view">
    {active && <><h1 className="screen-title hub-title">Hub.</h1><h1 className="spaces-title sr-only">Spaces</h1></>}
    <section aria-labelledby="quick-links" className="quick-links-panel"><div className="section-heading"><h2 id="quick-links">Quick links</h2><button type="button" className="text-accent text-sm font-semibold" onClick={() => onNotice(viewer.roles.includes('admin') ? 'Quick link editing is a later build.' : 'Admins pick Quick links. Editing is a later build.')}>Edit</button></div><div className="quick-links-grid">
      {data.quickLinks.map(link => <ExternalQuickLink key={link.label} label={link.label} target={link.target} mobile />)}
    </div></section>
    <nav aria-label="Hub destinations" className="hub-destinations">
      {['People', 'Groups', 'Trophies'].map((name, index) => <button key={name} type="button" onClick={event => index === 0 ? onPeople() : index === 1 ? onGroups() : onTrophies(event.currentTarget)} className="hub-link hub-destination border border-line bg-card text-sm font-semibold"><span className="destination-icon">{index === 0 ? <PersonIcon size={20} /> : index === 1 ? <GroupIcon size={20} /> : <TrophyIcon size={20} />}</span>{index === 1 && unreadGroups > 0 && <span className="destination-count" aria-label={`${unreadGroups} groups with unread activity`}>{unreadGroups}</span>}{name}</button>)}
    </nav>
    <section aria-labelledby="spaces-title"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="spaces-title" className="section-label">Spaces</h2><button type="button" onClick={() => setAll(value => !value)} className="min-h-11 text-sm font-semibold text-accent">{all ? 'Show selection' : 'See all'}</button></div>
      <div className="spaces-grid">
        {spaces.slice(0, all ? undefined : 6).map(space => <button type="button" key={space.id} onClick={event => onSpace(space.id, event.currentTarget)} data-space-id={space.id} className="space-card overflow-hidden border border-line bg-card text-left">
          <div className="space-cover" aria-hidden="true">{coverArt[space.id] ? <img src={publicAssetUrl(coverArt[space.id])} alt="" className={space.id === 'standin-0' ? 'academy-cover-art' : undefined} /> : <span className="font-title text-3xl">{space.name}</span>}</div>
          <div className="space-card-copy"><span className="space-card-title">{space.id === 'vault' ? 'Vault' : space.name}{['standin-1','standin-2'].includes(space.id) && <span className="space-live-dot" aria-label="Seasonal Space" />}</span><p>{subtitles[space.id] ?? (space.fictionalSubmission ? 'Community app preview' : 'Explore this Space')}</p></div>
        </button>)}
      </div>
      {all && canSubmitSpace(viewer) && <div className="mt-4 rounded-2xl border border-line bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl">Bring your app</h3><p className="mt-1 text-sm text-muted">Build it outside NXTU. Connect it after code review.</p></div><button type="button" className="primary-button min-h-11 px-4 text-sm font-semibold" onClick={event => { key.current = crypto.randomUUID(); setAdding(event.currentTarget); setError('') }}>+ Add a space</button></div></div>}
      {pending.length > 0 && <div className="mt-4 rounded-2xl border border-line bg-card p-4"><h3 className="text-xl">Pending engineer review</h3><ul className="mt-2 divide-y divide-line">{pending.map(submission => <li key={submission.id} className="py-3"><p className="text-sm font-semibold">{submission.name}</p><p className="mt-1 break-all text-xs text-muted">{submission.link}</p><p className="mt-1 text-xs text-muted">Submission saved in this demo. No app connected or data permissions granted.</p></li>)}</ul></div>}
    </section>
    {adding && <Sheet active={active} title="Add a space" wide returnFocus={adding} onClose={() => setAdding(null)}><p className="mb-4 text-sm leading-6 text-muted">Connect a web app built outside NXTU. An engineer must review its code before it gets people’s data or items. This demo only saves a fictional submission and contacts nobody.</p>
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); const error = onSubmit({ name, link, picture, opensWith: bars, endsAt: endsAt ? new Date(`${endsAt}T23:59:59Z`).toISOString() : null, permissions: { whoIsLooking: who, items, postInHome: false }, givePerPersonMax: items ? limit : 0 }, key.current); if (error) setError(error); else { setAdding(null); setName(''); setLink(''); setPicture(''); setEndsAt(''); setWho(true); setItems(false); setLimit(0); setBars('bars_on') } }}>
        <label className="space-field">Name<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Demo experience" /></label>
        <label className="space-field">Web app link (fictional)<input required type="url" value={link} onChange={event => setLink(event.target.value)} placeholder="https://space.example/app" /></label>
        <label className="space-field">Hub picture link (fictional)<input required type="url" value={picture} onChange={event => setPicture(event.target.value)} placeholder="https://space.example/cover.png" /></label><p className="text-xs text-muted">Use https:// links ending in .example. No code or image is fetched.</p>
        <label className="space-field">Opens with<select value={bars} onChange={event => setBars(event.target.value as typeof bars)}><option value="bars_on">Bars on</option><option value="bars_off">Bars off (full screen)</option></select></label>
        <label className="space-field">Until (optional, UTC)<input type="date" min="2026-12-04" value={endsAt} onChange={event => setEndsAt(event.target.value)} /></label>
        <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">Requested access · granted only after review</legend><label className="flex gap-3 text-sm"><input type="checkbox" checked={who} onChange={event => setWho(event.target.checked)} />Who’s looking: name, avatar and House</label><label className="flex gap-3 text-sm"><input type="checkbox" checked={items} onChange={event => setItems(event.target.checked)} />Give or spend X-Coins and items</label><label className="flex gap-3 text-sm text-muted"><input type="checkbox" disabled />Post in Feed · later</label></fieldset>
        {items && <label className="space-field">Maximum items given per person<input type="number" required min={0} max={100000} value={limit} onChange={event => setLimit(Number(event.target.value))} /><span className="text-xs text-muted">0 means spending only. Giving is capped across all item types.</span></label>}
        {error && <p role="alert" className="text-sm text-red">{error}</p>}<button className="primary-button min-h-11 px-4 text-sm font-semibold">Submit for engineer review</button>
      </form></Sheet>}
  </div>
}
