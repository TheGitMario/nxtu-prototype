import { useRef, useState } from 'react'
import type { SpaceSubmission } from '../types'
import Sheet from './Sheet'

export default function SpaceSubmissions({ active, showAdd, pending, returned = [], onSubmit, compact = false }: {
  active: boolean; showAdd: boolean; pending: SpaceSubmission[]; returned?: {submission:SpaceSubmission;note:string}[]; compact?: boolean
  onSubmit(input: Omit<SpaceSubmission, 'id' | 'uid' | 'status'>, key: string, revisionId?: string): string | null
}) {
  const [adding, setAdding] = useState<HTMLElement | null>(null)
  const [name, setName] = useState(''), [link, setLink] = useState(''), [picture, setPicture] = useState('')
  const [bars, setBars] = useState<'bars_on' | 'bars_off'>('bars_on'), [endsAt, setEndsAt] = useState('')
  const [who, setWho] = useState(true), [items, setItems] = useState(false), [limit, setLimit] = useState(0), [error, setError] = useState('')
  const key = useRef('')
  const [revision,setRevision] = useState<string>()
  const revise = (row:SpaceSubmission, opener:HTMLElement) => {
    key.current=crypto.randomUUID()
    setRevision(row.id);setAdding(opener);setError('')
    setName(row.name);setLink(row.link);setPicture(row.picture);setBars(row.opensWith);setEndsAt(row.endsAt?.slice(0,10) ?? '')
    setWho(row.permissions.whoIsLooking);setItems(row.permissions.items);setLimit(row.givePerPersonMax)
  }
  const add = <button type="button" className={compact ? 'fr-btn pri sm ml-auto' : 'primary-button min-h-11 px-4 text-sm font-semibold'} onClick={event => {
    key.current = crypto.randomUUID()
    setRevision(undefined); setName(''); setLink(''); setPicture(''); setAdding(event.currentTarget); setError('')
  }}>+ Add a space</button>
  return <>
      {showAdd && (compact ? add : <div className="mt-4 rounded-2xl border border-line bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl">Bring your app</h3><p className="mt-1 text-sm text-muted">Build it outside NXTU. Connect it after code review.</p></div>{add}</div></div>)}
      {pending.length > 0 && <div className="mt-4 rounded-2xl border border-line bg-card p-4"><h3 className="text-xl">Pending engineer review</h3><ul className="mt-2 divide-y divide-line">{pending.map(submission => <li key={submission.id} className="py-3"><p className="text-sm font-semibold">{submission.name}</p><p className="mt-1 break-all text-xs text-muted">{submission.link}</p><p className="mt-1 text-xs text-muted">Submission saved in this demo. No app connected or data permissions granted.</p></li>)}</ul></div>}
    {!!returned.length && <section className="release-card story-quote mt-4"><h3>Changes requested</h3>
      {returned.map(({submission,note}) => <div key={submission.id} className="mt-2"><strong>{submission.name}</strong><p>{note}</p>
        <button type="button" className="release-link" onClick={event => revise(submission,event.currentTarget)}>Edit and resubmit</button></div>)}
    </section>}
    {adding && <Sheet active={active} title={revision ? 'Revise Space submission' : 'Add a space'} wide returnFocus={adding} onClose={() => setAdding(null)}><p className="mb-4 text-sm leading-6 text-muted">Submit a fictional web app for engineer review. Pending submissions stay isolated from live community and candidate data.</p>
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); const error = onSubmit({ name, link, picture, opensWith: bars, endsAt: endsAt ? new Date(`${endsAt}T23:59:59Z`).toISOString() : null, permissions: { whoIsLooking: who, items, postInHome: false }, givePerPersonMax: items ? limit : 0 }, key.current, revision); if (error) setError(error); else { setAdding(null); setName(''); setLink(''); setPicture(''); setEndsAt(''); setWho(true); setItems(false); setLimit(0); setBars('bars_on') } }}>
        <label className="space-field">Name<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Demo experience" /></label>
        <label className="space-field">Web app link (fictional)<input required type="url" value={link} onChange={event => setLink(event.target.value)} placeholder="https://space.example/app" /></label>
        <label className="space-field">Hub picture link (fictional)<input required type="url" value={picture} onChange={event => setPicture(event.target.value)} placeholder="https://space.example/cover.png" /></label><p className="text-xs text-muted">Use https:// links ending in .example. No code or image is fetched.</p>
        <label className="space-field">Opens with<select value={bars} onChange={event => setBars(event.target.value as typeof bars)}><option value="bars_on">Bars on</option><option value="bars_off">Bars off (full screen)</option></select></label>
        <label className="space-field">Until (optional, UTC)<input type="date" min="2026-12-04" value={endsAt} onChange={event => setEndsAt(event.target.value)} /></label>
        <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">Requested access · granted only after review</legend><label className="flex gap-3 text-sm"><input type="checkbox" checked={who} onChange={event => setWho(event.target.checked)} />Who’s looking: name, avatar and House</label><label className="flex gap-3 text-sm"><input type="checkbox" checked={items} onChange={event => setItems(event.target.checked)} />Give or spend X-Coins and items</label><label className="flex gap-3 text-sm text-muted"><input type="checkbox" disabled />Post in Feed · later</label></fieldset>
        {items && <label className="space-field">Maximum items given per person<input type="number" required min={0} max={100000} value={limit} onChange={event => setLimit(Number(event.target.value))} /><span className="text-xs text-muted">0 means spending only. Giving is capped across all item types.</span></label>}
        {error && <p role="alert" className="text-sm text-red">{error}</p>}<button className="primary-button min-h-11 px-4 text-sm font-semibold">Submit for engineer review</button>
      </form></Sheet>}
  </>
}
